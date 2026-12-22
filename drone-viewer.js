// Page-specific reader for the local GLB's indexed, untransformed meshes.
(() => {
    'use strict';

    function readDrone(buffer) {
        const header = new DataView(buffer);
        const length = header.getUint32(12, true);
        const offset = length + 28;
        if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 ||
            header.getUint32(8, true) !== buffer.byteLength) throw Error('Invalid GLB');
        const model = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
        function array(index, Type, components) {
            const accessor = model.accessors[index];
            const view = model.bufferViews[accessor.bufferView];
            return new Type(buffer, offset + view.byteOffset, accessor.count * components);
        }
        const { POSITION, NORMAL, TEXCOORD_0 } = model.meshes[0].primitives[0].attributes;
        const vertices = array(POSITION, Float32Array, 3);
        const normals = array(NORMAL, Float32Array, 3);
        const uvs = TEXCOORD_0 !== undefined ? array(TEXCOORD_0, Float32Array, 2) : new Float32Array((vertices.length / 3) * 2);
        const anchors = model.meshes.map(mesh => mesh.extras.anchors);
        const batches = model.meshes.flatMap((mesh, part) => mesh.primitives.map(primitive => {
            const material = model.materials[primitive.material];
            return { part, indices: array(primitive.indices, Uint16Array, 1), material };
        }));
        const images = (model.images || []).map(img => {
            const view = model.bufferViews[img.bufferView];
            return { bytes: new Uint8Array(buffer, offset + view.byteOffset, view.byteLength), mime: img.mimeType || 'image/png' };
        });
        const textures = (model.textures || []).map(tex => tex.source);
        if (anchors.length !== 6 || !batches.length || !vertices.length) throw Error('Missing geometry');
        // Build conservative bounds once for small runs of adjacent triangles.
        // These accelerate annotation visibility only. GPU indices stay intact.
        const blocks = [];
        // The lens centre and its close-fitting black housing share the frame mesh.
        anchors.push([[0, .025, 1.625]]);
        for (const { indices, part } of batches) {
            for (let start = 0; start < indices.length; start += 48 * 3) {
                const end = Math.min(start + 48 * 3, indices.length);
                const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
                for (let i = start; i < end; i++) {
                    for (let axis = 0; axis < 3; axis++) {
                        const v = vertices[indices[i] * 3 + axis];
                        min[axis] = Math.min(min[axis], v);
                        max[axis] = Math.max(max[axis], v);
                    }
                }
                blocks.push({ indices, part, start, end,
                    center: min.map((v,i) => (max[i] + v) / 2),
                    extent: min.map((v,i) => (max[i] - v) / 2) });
            }
        }
        return { vertices, normals, uvs, anchors, batches, blocks, images, textures };
    }

    // Project in the same orthographic basis used by the GPU. The first two
    // rows map to the 2:1 image, and positive depth points toward the viewer.
    function project(model, camera, projected) {
        const { yaw, pitch, zoom } = camera;
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const a = Math.cos(pitch), b = Math.sin(pitch);
        const basis = new Float32Array([c, b*s, -a*s, 0, a, b, s, -b*c, a*c]);
        const v = model.vertices;
        let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
        for (let i = 0; i < v.length; i += 3) {
            const x = v[i], y = v[i+1], z = v[i+2];
            const u = projected[i] = c*x + s*z;
            const w = projected[i+1] = b*s*x + a*y - b*c*z;
            projected[i+2] = -a*s*x + b*y + a*c*z;
            left = Math.min(left, u);
            right = Math.max(right, u);
            bottom = Math.min(bottom, w);
            top = Math.max(top, w);
        }
        const scale = zoom * Math.min(1.91 / (right - left), .935 / (top - bottom));
        const centre = [(right + left) / 2, (top + bottom) / 2];
        function screen([x, y, z]) {
            const u = c*x + s*z, w = b*s*x + a*y - b*c*z;
            return [50 + (u - centre[0])*scale*50, 50 - (w - centre[1])*scale*100];
        }

        for (const block of model.blocks) {
            const [x,y,z] = block.center, [dx,dy,dz] = block.extent;
            block.u = c*x + s*z;
            block.w = b*s*x + a*y - b*c*z;
            block.du = Math.abs(c)*dx + Math.abs(s)*dz + 1e-5;
            block.dw = Math.abs(b*s)*dx + Math.abs(a)*dy + Math.abs(b*c)*dz + 1e-5;
        }
        // A ray through an anchor must hit that component first. Check other
        // physical attachment points (e.g. another rotor) if it is obscured.
        function visible(point, part) {
            const [x, y] = screen(point);
            if (x < 2 || x > 98 || y < 1 || y > 99) return false;
            const [px, py, pz] = point;
            const u = c*px + s*pz, w = b*s*px + a*py - b*c*pz;
            const depth = -a*s*px + b*py + a*c*pz;
            let nearest = -Infinity, hit = -1;
            for (const block of model.blocks) {
                if (Math.abs(block.u-u) > block.du || Math.abs(block.w-w) > block.dw) continue;
                const ids = block.indices;
                for (let j = block.start; j < block.end; j += 3) {
                    const i0 = 3*ids[j], i1 = 3*ids[j+1], i2 = 3*ids[j+2];
                    const x0 = projected[i0], x1 = projected[i1], x2 = projected[i2];
                    if ((u < x0 && u < x1 && u < x2) || (u > x0 && u > x1 && u > x2)) continue;
                    const y0 = projected[i0+1], y1 = projected[i1+1], y2 = projected[i2+1];
                    if ((w < y0 && w < y1 && w < y2) || (w > y0 && w > y1 && w > y2)) continue;
                    const det = (x1-x0)*(y2-y0) - (y1-y0)*(x2-x0);
                    if (Math.abs(det) < 1e-10) continue;
                    const f = ((u-x0)*(y2-y0) - (w-y0)*(x2-x0)) / det;
                    const g = ((w-y0)*(x1-x0) - (u-x0)*(y1-y0)) / det;
                    if (f < 0 || g < 0 || f+g > 1) continue;
                    const z = (1-f-g)*projected[i0+2] + f*projected[i1+2] + g*projected[i2+2];
                    if (z > nearest) {
                        nearest = z;
                        hit = block.part;
                    }
                }
            }
            if (part === 6) return a*c > 0 && hit === 2 && Math.abs(nearest - depth) < .045;
            return hit === part && Math.abs(nearest - depth) < .44;
        }
        const points = model.anchors.map((options, part) => {
            const point = options.find(p => visible(p, part));
            return point ? screen(point) : null;
        });
        const feet = [-1.59, 1.59].map(x => [-1.62, 1.62].map(z => screen([x, -2.185, z])));
        return { basis, centre, scale, points, feet };
    }

    async function decodeEmbeddedTextures(gl, model) {
        const result = [];
        for (const imgInfo of model.images) {
            const blob = new Blob([imgInfo.bytes], { type: imgInfo.mime });
            const url = URL.createObjectURL(blob);
            try {
                const img = new Image();
                img.decoding = 'async';
                img.src = url;
                await img.decode();
                const tex = gl.createTexture();
                gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
                gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                result.push(tex);
            } finally {
                URL.revokeObjectURL(url);
            }
        }
        return result;
    }

    function renderer(gl, model, gpuTextures) {
        const program = gl.createProgram();
        function shader(type, source) {
            const id = gl.createShader(type);
            gl.shaderSource(id, source);
            gl.compileShader(id);
            if (!gl.getShaderParameter(id, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(id));
            gl.attachShader(program, id);
            gl.deleteShader(id);
        }
        shader(gl.VERTEX_SHADER, `
            attribute vec3 position, normal;
            attribute vec2 texcoord;
            uniform mat3 basis;
            uniform vec2 centre;
            uniform float scale;
            varying mediump vec3 n, local;
            varying mediump vec2 uv;
            void main() {
                vec3 p = basis * position;
                gl_Position = vec4((p.xy - centre) * vec2(scale, 2.0*scale), -p.z * .15, 1.0);
                n = basis * normal;
                local = position;
                uv = texcoord;
            }`);
        shader(gl.FRAGMENT_SHADER, `
            precision mediump float;
            varying vec3 n, local;
            varying vec2 uv;
            uniform vec3 paint;
            uniform float roughness, metal, weave, light, hasTex;
            uniform sampler2D decalTex;
            void main() {
                vec3 N = normalize(n);
                vec3 L = normalize(vec3(-.55, .88, .76));
                float diffuse = .48 + .19*N.y + .66*max(0.0,dot(N,L));
                if (hasTex > 0.5) {
                    vec4 tex = texture2D(decalTex, uv);
                    if (tex.a < 0.04) discard;
                    vec3 linear = pow(max(tex.rgb, vec3(0)), vec3(2.2)) * clamp(diffuse * .92 + .18, .74, 1.06);
                    gl_FragColor = vec4(pow(max(linear, vec3(0)), vec3(1./2.2)), tex.a);
                    return;
                }
                float shine = pow(max(0.0,dot(N,normalize(L+vec3(0,0,1)))),mix(90.,12.,roughness));
                float edge = pow(1.-abs(N.z),3.);
                float pattern = sin(143.*local.x)*sin(143.*local.z);
                vec3 color = paint * (diffuse + light + .08*weave*pattern);
                color += vec3((.06 + metal*.23)*shine + edge*(.018 + metal*.065));
                gl_FragColor = vec4(pow(max(color,vec3(0)),vec3(1./2.2)),1.);
            }`);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        function attribute(name, data, size) {
            const loc = gl.getAttribLocation(program, name);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
        }
        attribute('position', model.vertices, 3);
        attribute('normal', model.normals, 3);
        attribute('texcoord', model.uvs, 2);
        const indices = new Uint16Array(model.batches.reduce((n, batch) => n + batch.indices.length, 0));
        let cursor = 0;
        for (const batch of model.batches) {
            indices.set(batch.indices, cursor);
            batch.offset = cursor * 2;
            cursor += batch.indices.length;
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        const fallbackTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, fallbackTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
        const u = {};
        for (const key of ['basis','centre','scale','paint','roughness','metal','weave','light','hasTex','decalTex']) {
            u[key] = gl.getUniformLocation(program, key);
        }
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(u.decalTex, 0);
        const opaqueBatches = model.batches.filter(b => b.material.alphaMode !== 'BLEND');
        const decalBatches = model.batches.filter(b => b.material.alphaMode === 'BLEND');
        return ({ basis, centre, scale }) => {
            gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.uniformMatrix3fv(u.basis, false, basis);
            gl.uniform2fv(u.centre, centre);
            gl.uniform1f(u.scale, scale);
            gl.disable(gl.BLEND);
            gl.disable(gl.POLYGON_OFFSET_FILL);
            gl.depthMask(true);
            gl.uniform1f(u.hasTex, 0);
            gl.bindTexture(gl.TEXTURE_2D, fallbackTex);
            for (const { material, indices, offset } of opaqueBatches) {
                const pbr = material.pbrMetallicRoughness;
                gl.uniform3fv(u.paint, pbr.baseColorFactor.slice(0, 3));
                gl.uniform1f(u.roughness, pbr.roughnessFactor);
                gl.uniform1f(u.metal, pbr.metallicFactor);
                gl.uniform1f(u.weave, material.name === 'fiber' ? 1 : 0);
                gl.uniform1f(u.light, material.name === 'lamp' ? .8 : 0);
                gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, offset);
            }
            if (decalBatches.length) {
                gl.enable(gl.BLEND);
                gl.enable(gl.POLYGON_OFFSET_FILL);
                gl.polygonOffset(-1, -1);
                gl.depthMask(false);
                gl.uniform1f(u.hasTex, 1);
                for (const { material, indices, offset } of decalBatches) {
                    const pbr = material.pbrMetallicRoughness;
                    const texIdx = pbr.baseColorTexture?.index;
                    const imgIdx = texIdx !== undefined ? model.textures[texIdx] : undefined;
                    const tex = imgIdx !== undefined ? gpuTextures[imgIdx] : null;
                    if (!tex) continue;
                    gl.bindTexture(gl.TEXTURE_2D, tex);
                    gl.uniform3fv(u.paint, pbr.baseColorFactor.slice(0, 3));
                    gl.uniform1f(u.roughness, pbr.roughnessFactor);
                    gl.uniform1f(u.metal, pbr.metallicFactor);
                    gl.uniform1f(u.weave, 0);
                    gl.uniform1f(u.light, 0);
                    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, offset);
                }
                gl.depthMask(true);
                gl.disable(gl.POLYGON_OFFSET_FILL);
                gl.disable(gl.BLEND);
            }
        };
    }

    window.loadDroneModel = async (canvas, update, interact, fail) => {
        const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
        if (!gl) throw Error('WebGL unavailable');
        const response = await fetch('assets/models/drone-product.glb');
        if (!response.ok) throw Error('Model unavailable');
        const model = readDrone(await response.arrayBuffer());
        const gpuTextures = await decodeEmbeddedTextures(gl, model);
        const render = renderer(gl, model, gpuTextures);
        const projected = new Float32Array(model.vertices.length);
        const initial = { yaw: 0, pitch: .105, zoom: 1 };
        const camera = { ...initial };
        const pointers = new Map();
        let frame = 0, failed = false;
        const events = new AbortController();
        const options = { signal: events.signal };
        const compact = matchMedia('(max-width: 1024px)');
        const resize = new ResizeObserver(request);
        const limited = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
        let visible = !('IntersectionObserver' in window);
        let lastView;
        let pixelCap = limited ? 1.25 : 2;
        let lateFrames = 0;
        const visibility = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) request();
        }) : null;
        function fallback() {
            failed = true;
            cancelAnimationFrame(frame);
            resize.disconnect();
            visibility?.disconnect();
            events.abort();
            interact(false);
            fail();
        }
        function draw(now) {
            frame = 0;
            if (failed || !visible || document.hidden || !canvas.clientWidth) return;
            const dpr = Math.min(devicePixelRatio || 1, pixelCap, compact.matches ? 1.75 : 2);
            const width = Math.min(1500, Math.round(canvas.clientWidth * dpr));
            if (width === canvas.width && lastView && lastView.yaw === camera.yaw &&
                lastView.pitch === camera.pitch && lastView.zoom === camera.zoom) return;
            if (width !== canvas.width) {
                canvas.width = width;
                canvas.height = Math.round(width / 2);
            }
            try {
                lastView = { ...camera };
                const result = project(model, camera, projected);
                render(result);
                if (gl.isContextLost()) return fallback();
                update(result);
                // Only reduce buffer resolution after sustained main-thread pressure.
                lateFrames = performance.now() - now > 18 ? lateFrames + 1 : 0;
                if (lateFrames >= 8) pixelCap = 1.25;
            } catch {
                fallback();
            }
        }
        function request() {
            if (visible && !document.hidden && !failed && !frame) frame = requestAnimationFrame(draw);
        }
        function move(dx, dy, zoom = 1) {
            camera.yaw += dx;
            camera.pitch = Math.max(-1.55, Math.min(1.55, camera.pitch + dy));
            camera.zoom = Math.max(.75, Math.min(1.85, camera.zoom * zoom));
            request();
        }
        function action(key) {
            switch (key) {
                case 'ArrowLeft': move(-.16, 0); break;
                case 'ArrowRight': move(.16, 0); break;
                case 'ArrowUp': move(0, .13); break;
                case 'ArrowDown': move(0, -.13); break;
                case '+': case '=': move(0, 0, 1.16); break;
                case '-': move(0, 0, 1 / 1.16); break;
                case 'Home': Object.assign(camera, initial); request(); break;
                default: return false;
            }
            interact(pointers.size > 0);
            return true;
        }
        canvas.addEventListener('keydown', event => {
            if (!event.ctrlKey && !event.metaKey && !event.altKey && action(event.key)) event.preventDefault();
        }, options);
        canvas.addEventListener('pointerdown', event => {
            if (event.button !== 0 || pointers.size >= 2) return;
            canvas.setPointerCapture(event.pointerId);
            pointers.set(event.pointerId, event);
            interact(true);
        }, options);
        function distance() {
            const [a, b] = pointers.values();
            return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
        }
        canvas.addEventListener('pointermove', event => {
            const old = pointers.get(event.pointerId);
            if (!old) return;
            const span = pointers.size === 2 ? distance() : 0;
            pointers.set(event.pointerId, event);
            if (span) move(0, 0, distance() / span);
            else {
                const k = Math.PI / Math.max(220, canvas.clientWidth);
                move((event.clientX - old.clientX)*k, (event.clientY - old.clientY)*k);
            }
        }, options);
        function release(event) {
            if (pointers.delete(event.pointerId) && !pointers.size) interact(false);
        }
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            canvas.addEventListener(type, release, options);
        }
        canvas.addEventListener('webglcontextlost', fallback, options);
        canvas.closest('.landing-display').querySelectorAll('[data-camera]').forEach(button => {
            button.addEventListener('click', () => action(button.dataset.camera), options);
        });
        // Observe the landing slot, not the canvas travelling with the PNG.
        visibility?.observe(canvas.closest('.landing'));
        document.addEventListener('visibilitychange', request, options);
        resize.observe(canvas);
        request();
    };
})();
