// Custom Vanilla WebGL GLB 2.0 renderer for the Mo Krushi IoT Soil Testing Device.
// Supports Status LED power state, 3D soil cutaway, and exact 3D-to-2D anchor projection.
(() => {
    'use strict';

    async function loadImageFromUrl(url) {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        await img.decode();
        return img;
    }

    function readGlb(buffer) {
        const dv = new DataView(buffer);
        if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2) {
            throw new Error('Invalid GLB header');
        }
        const totalLen = dv.getUint32(8, true);
        if (totalLen !== buffer.byteLength) {
            throw new Error('Truncated GLB');
        }
        const jsonLen = dv.getUint32(12, true);
        if (dv.getUint32(16, true) !== 0x4E4F534A) throw new Error('Missing JSON chunk');
        const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLen)));
        const binOffset = 20 + jsonLen + 8;

        function readAccessor(idx, Type, components) {
            const acc = gltf.accessors[idx];
            const bv = gltf.bufferViews[acc.bufferView];
            const byteOffset = binOffset + (bv.byteOffset || 0) + (acc.byteOffset || 0);
            const slice = buffer.slice(byteOffset, byteOffset + acc.count * components * Type.BYTES_PER_ELEMENT);
            return new Type(slice);
        }

        const meshes = gltf.meshes.map(m => {
            const prim = m.primitives[0];
            const mat = gltf.materials[prim.material];
            return {
                name: m.name,
                anchors: m.extras?.anchors || [],
                positions: readAccessor(prim.attributes.POSITION, Float32Array, 3),
                normals: readAccessor(prim.attributes.NORMAL, Float32Array, 3),
                uvs: prim.attributes.TEXCOORD_0 !== undefined
                    ? readAccessor(prim.attributes.TEXCOORD_0, Float32Array, 2)
                    : new Float32Array((gltf.accessors[prim.attributes.POSITION].count) * 2),
                indices: readAccessor(prim.indices, Uint16Array, 1),
                material: mat
            };
        });

        return { meshes };
    }

    function makeQuad(positions, normals, uvs, indices, p0, p1, p2, p3, u0, v0, u1, v1) {
        const base = positions.length / 3;
        const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
        const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
        let nx = e1[1] * e2[2] - e1[2] * e2[1];
        let ny = e1[2] * e2[0] - e1[0] * e2[2];
        let nz = e1[0] * e2[1] - e1[1] * e2[0];
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        for (const p of [p0, p1, p2, p3]) {
            positions.push(p[0], p[1], p[2]);
            normals.push(nx, ny, nz);
        }
        uvs.push(u0, v1, u1, v1, u1, v0, u0, v0);
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    function buildSoilGeometry() {
        const hw = 1.24;
        const hd = 0.64;
        const depth = 1.08;
        const top = 0.0;
        const bot = -depth;
        const splitZ = -0.025;

        const topP = [], topN = [], topU = [], topI = [];
        makeQuad(topP, topN, topU, topI,
            [-hw, top,  hd], [ hw, top,  hd], [ hw, top, -hd], [-hw, top, -hd], 0, 0, 2, 1.2);

        const backP = [], backN = [], backU = [], backI = [];
        makeQuad(backP, backN, backU, backI,
            [-hw, bot, splitZ], [ hw, bot, splitZ], [ hw, top, splitZ], [-hw, top, splitZ], 0, 0, 1.6, 1);
        makeQuad(backP, backN, backU, backI,
            [ hw, bot, -hd], [-hw, bot, -hd], [-hw, top, -hd], [ hw, top, -hd], 0, 0, 1.6, 1);
        makeQuad(backP, backN, backU, backI,
            [-hw, bot, -hd], [-hw, bot,  hd], [-hw, top,  hd], [-hw, top, -hd], 0, 0, 1, 1);
        makeQuad(backP, backN, backU, backI,
            [ hw, bot,  hd], [ hw, bot, -hd], [ hw, top, -hd], [ hw, top,  hd], 0, 0, 1, 1);
        makeQuad(backP, backN, backU, backI,
            [-hw, bot, -hd], [ hw, bot, -hd], [ hw, bot,  hd], [-hw, bot,  hd], 0, 0, 1.5, 1);

        const frontP = [], frontN = [], frontU = [], frontI = [];
        makeQuad(frontP, frontN, frontU, frontI,
            [-hw, bot,  hd], [ hw, bot,  hd], [ hw, top,  hd], [-hw, top,  hd], 0, 0, 1.6, 1);

        return {
            top:   { positions: new Float32Array(topP), normals: new Float32Array(topN), uvs: new Float32Array(topU), indices: new Uint16Array(topI) },
            back:  { positions: new Float32Array(backP), normals: new Float32Array(backN), uvs: new Float32Array(backU), indices: new Uint16Array(backI) },
            front: { positions: new Float32Array(frontP), normals: new Float32Array(frontN), uvs: new Float32Array(frontU), indices: new Uint16Array(frontI) }
        };
    }

    function uploadMesh(gl, data) {
        const vboPos = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vboPos);
        gl.bufferData(gl.ARRAY_BUFFER, data.positions, gl.STATIC_DRAW);

        const vboNrm = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vboNrm);
        gl.bufferData(gl.ARRAY_BUFFER, data.normals, gl.STATIC_DRAW);

        const vboUv = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vboUv);
        gl.bufferData(gl.ARRAY_BUFFER, data.uvs, gl.STATIC_DRAW);

        const ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);

        return { vboPos, vboNrm, vboUv, ibo, count: data.indices.length };
    }

    function createTexture(gl, image) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        const isPow2 = (n) => (n & (n - 1)) === 0;
        if (isPow2(image.width) && isPow2(image.height)) {
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        } else {
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return tex;
    }

    function buildProgram(gl) {
        const vsSrc = `
            attribute vec3 aPos;
            attribute vec3 aNrm;
            attribute vec2 aUv;
            uniform mat3 uRot;
            uniform vec3 uTranslate;
            uniform vec2 uOffset;
            uniform float uScale;
            uniform float uAspect;
            varying vec3 vNrm;
            varying vec2 vUv;
            void main() {
                vec3 p = uRot * (aPos + uTranslate);
                vec3 n = normalize(uRot * aNrm);
                float persp = 1.0 / (1.0 - p.z * 0.14);
                vec2 clip = (p.xy * persp + uOffset) * vec2(uScale / uAspect, uScale);
                gl_Position = vec4(clip, -p.z * 0.22, 1.0);
                vNrm = n;
                vUv = aUv;
            }
        `;
        const fsSrc = `
            precision mediump float;
            varying vec3 vNrm;
            varying vec2 vUv;
            uniform vec3 uBaseColor;
            uniform float uMetallic;
            uniform float uRoughness;
            uniform float uAlpha;
            uniform float uHasTex;
            uniform float uIsDisplay;
            uniform float uDisplayOn;
            uniform float uLoadingDot;
            uniform float uIsProbe;
            uniform float uIsLed;
            uniform float uLedOn;
            uniform float uHighlight;
            uniform sampler2D uTex;
            void main() {
                vec3 N = normalize(vNrm);
                vec3 V = vec3(0.0, 0.0, 1.0);
                vec3 Lglass = normalize(vec3(-0.45, 0.72, 0.85));

                // Scroll-controlled backlight, including a completely black off state.
                if (uIsDisplay > 0.5) {
                    float gSpec = pow(max(0.0, dot(N, normalize(Lglass + V))), 120.0) * 0.07;
                    float edge = pow(1.0 - max(0.0, dot(N, V)), 4.0) * 0.04;
                    if (uDisplayOn <= 0.0 || uHasTex < 0.5) {
                        gl_FragColor = vec4(0.0, 0.0, 0.0, uAlpha);
                        return;
                    }
                    vec3 texColor = texture2D(uTex, vUv).rgb;
                    // Highlight one of the three printed dots without re-uploading the panel.
                    if (uLoadingDot >= 0.0) {
                        vec2 center = vec2(210.0 + 46.0 * uLoadingDot, 427.0);
                        float d = distance(vUv * 512.0, center);
                        texColor = mix(texColor, vec3(.447, .953, .925), 1.0 - smoothstep(10.0, 14.0, d));
                    }
                    gl_FragColor = vec4(uDisplayOn * clamp(texColor + vec3(gSpec * 0.5 + edge * 0.4), 0.0, 1.0), uAlpha);
                    return;
                }

                // Status LED: dark smoked lens when OFF, glowing cyan when ON
                if (uIsLed > 0.5) {
                    if (uLedOn < 0.5) {
                        vec3 darkLens = vec3(0.05, 0.09, 0.11);
                        float gSpec = pow(max(0.0, dot(N, normalize(Lglass + V))), 80.0) * 0.14;
                        gl_FragColor = vec4(clamp(darkLens + vec3(gSpec), 0.0, 1.0), uAlpha);
                        return;
                    }
                    float core = 0.65 + 0.35 * max(0.0, dot(N, V));
                    vec3 cyan = vec3(0.06, 0.92, 1.0) * core + vec3(0.35, 0.98, 1.0) * pow(core, 4.0) * 0.5;
                    gl_FragColor = vec4(clamp(cyan, 0.0, 1.0), uAlpha);
                    return;
                }

                vec3 Lkey  = normalize(vec3(-0.60, 0.76, 0.82));
                vec3 Lfill = normalize(vec3(0.72, 0.16, 0.52));
                vec3 Lrim  = normalize(vec3(0.28, 0.85, -0.58));

                vec3 Hkey  = normalize(Lkey + V);
                vec3 Hfill = normalize(Lfill + V);

                float ndl1 = max(0.0, dot(N, Lkey));
                float ndl2 = max(0.0, dot(N, Lfill));
                float ndlRim = max(0.0, dot(N, Lrim));

                vec3 texSample = uHasTex > 0.5 ? texture2D(uTex, vUv).rgb : vec3(1.0);
                vec3 albedo = uBaseColor * (uHasTex > 0.5 ? pow(max(texSample, vec3(0.0)), vec3(2.2)) : vec3(1.0));

                float ambient = uMetallic > 0.5 ? 0.22 : (0.30 + 0.10 * N.y);
                float diffWeight = 1.0 - uMetallic * 0.45;
                vec3 lit = albedo * (ambient + (ndl1 * 0.78 + ndl2 * 0.22 + ndlRim * 0.18) * diffWeight);

                float shininess = mix(118.0, 12.0, uRoughness);
                float spec1 = pow(max(0.0, dot(N, Hkey)), shininess);
                float spec2 = pow(max(0.0, dot(N, Hfill)), shininess * 0.65) * 0.45;
                vec3 specColor = mix(vec3(1.0), albedo * 1.15 + vec3(0.18), uMetallic);
                lit += specColor * (spec1 + spec2) * (0.10 + uMetallic * 0.78);

                if (uIsProbe > 0.5) {
                    float band1 = exp(-pow((N.x - 0.34) * 5.2, 2.0));
                    float band2 = exp(-pow((N.x + 0.42) * 7.5, 2.0));
                    float darkStripe = exp(-pow((N.x + 0.08) * 6.0, 2.0));
                    lit = lit * (0.58 + 0.58 * band1 + 0.34 * band2 - 0.32 * darkStripe);
                    lit += vec3(0.88, 0.90, 0.92) * (band1 * 0.36 + band2 * 0.18);
                }

                float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);
                lit += vec3(0.82, 0.87, 0.92) * fresnel * (0.04 + uMetallic * 0.36);

                lit = mix(lit, lit * 1.16 + vec3(0.04, 0.05, 0.02), uHighlight * 0.42);
                vec3 outColor = pow(max(lit, vec3(0.0)), vec3(1.0 / 2.2));
                gl_FragColor = vec4(clamp(outColor, 0.0, 1.0), uAlpha);
            }
        `;

        function compile(type, src) {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
            return s;
        }
        const prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        return prog;
    }

    function rotMatrix(yaw, pitch, roll) {
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const cr = Math.cos(roll), sr = Math.sin(roll);
        return new Float32Array([
            cr * cy + sr * sp * sy, sr * cy - cr * sp * sy, -cp * sy,
            -sr * cp,               cr * cp,                -sp,
            cr * sy - sr * sp * cy, sr * sy + cr * sp * cy,  cp * cy
        ]);
    }

    // Project the corners of each mesh's bounds with the shader's perspective.
    // This also gives the cylindrical centre probe a rotation-independent axis.
    function meshBounds(positions) {
        const min = [Infinity, Infinity, Infinity];
        const max = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < positions.length; i++) {
            const axis = i % 3;
            min[axis] = Math.min(min[axis], positions[i]);
            max[axis] = Math.max(max[axis], positions[i]);
        }
        const corners = [];
        for (const x of [min[0], max[0]]) {
            for (const y of [min[1], max[1]]) {
                for (const z of [min[2], max[2]]) corners.push([x, y, z]);
            }
        }
        return { corners, center: min.map((v, i) => (v + max[i]) / 2) };
    }

    function projectLocal(rot, point, shift) {
        const [x, y, z] = point;
        const depth = rot[2]*x + rot[5]*(y + shift) + rot[8]*z;
        const k = 1 / (1 - depth * .14);
        return [
            (rot[0]*x + rot[3]*(y + shift) + rot[6]*z) * k,
            (rot[1]*x + rot[4]*(y + shift) + rot[7]*z) * k
        ];
    }

    function compactFrame(state, aspect, rot, bounds, soilBounds) {
        let side = 0, top = -Infinity, bottom = Infinity;
        function include(corners, matrix, shift) {
            for (const point of corners) {
                const [x, y] = projectLocal(matrix, point, shift);
                side = Math.max(side, Math.abs(x));
                bottom = Math.min(bottom, y);
                top = Math.max(top, y);
            }
        }
        include(bounds, rot, state.deviceY);
        const deviceLimit = Math.min(.91 * aspect / side, 1.85 / (top - bottom));
        // Fit the illustrative soil bed to the column without scaling the device.
        const soilRot = rot.slice();
        const span = Math.min(1, Math.max(.48, aspect * 1.28));
        for (let i = 0; i < 3; i++) soilRot[i] *= span;
        const center = (top + bottom) / 2;
        // Finish framing before the soil fades in. Reserve the raised antenna's
        // height throughout insertion so the camera doesn't follow the probes.
        const blend = Math.min(1, state.soilOpacity / .12);
        const opacity = Math.min(state.soilOpacity, Math.max(0, (state.soilOpacity - .12) * 2.2));
        if (blend) {
            include(soilBounds, soilRot, state.soilY);
            include(bounds, rot, .46);
        }
        const limit = Math.min(.91 * aspect / side, 1.85 / (top - bottom));
        const scale = Math.min(state.zoom, deviceLimit + (limit - deviceLimit) * blend);
        const offset = -center + (center - (top + bottom) / 2) * blend;
        return { scale, offset, soilRot, opacity };
    }

    window.createSoilViewer = async function (canvas, onReady, onFail) {
        let gl;
        try {
            gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
            if (!gl) throw new Error('WebGL unavailable');

            const res = await fetch('assets/models/soil-product.glb');
            if (!res.ok) throw new Error('soil-product.glb not found');
            const model = readGlb(await res.arrayBuffer());
            // The device has two probes and no antenna; the GLB was modelled with three probes and one.
            model.meshes = model.meshes.filter(m => !['Sensor_Probe_02', 'Antenna', 'Antenna_Base'].includes(m.name));
            // The front carries an analog needle dial; its frame takes the body's silver material.
            const body = model.meshes.find(m => m.name === 'Main_Enclosure').material;
            for (const m of model.meshes) if (m.name === 'Front_Bezel') m.material = body;

            const prog = buildProgram(gl);
            gl.useProgram(prog);
            gl.enable(gl.DEPTH_TEST);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

            const loc = {
                aPos: gl.getAttribLocation(prog, 'aPos'),
                aNrm: gl.getAttribLocation(prog, 'aNrm'),
                aUv:  gl.getAttribLocation(prog, 'aUv'),
                uRot: gl.getUniformLocation(prog, 'uRot'),
                uTranslate: gl.getUniformLocation(prog, 'uTranslate'),
                uOffset: gl.getUniformLocation(prog, 'uOffset'),
                uScale: gl.getUniformLocation(prog, 'uScale'),
                uAspect: gl.getUniformLocation(prog, 'uAspect'),
                uBaseColor: gl.getUniformLocation(prog, 'uBaseColor'),
                uMetallic: gl.getUniformLocation(prog, 'uMetallic'),
                uRoughness: gl.getUniformLocation(prog, 'uRoughness'),
                uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
                uHasTex: gl.getUniformLocation(prog, 'uHasTex'),
                uIsDisplay: gl.getUniformLocation(prog, 'uIsDisplay'),
                uDisplayOn: gl.getUniformLocation(prog, 'uDisplayOn'),
                uLoadingDot: gl.getUniformLocation(prog, 'uLoadingDot'),
                uIsProbe: gl.getUniformLocation(prog, 'uIsProbe'),
                uIsLed: gl.getUniformLocation(prog, 'uIsLed'),
                uLedOn: gl.getUniformLocation(prog, 'uLedOn'),
                uHighlight: gl.getUniformLocation(prog, 'uHighlight'),
                uTex: gl.getUniformLocation(prog, 'uTex')
            };

            // Needle dial: rests at DRY out of the soil, swings to MOIST while testing.
            const NEEDLE = { analysis: 0.35, readings: 0.5 };
            const dial = document.createElement('canvas');
            dial.width = dial.height = 512;
            const ink = dial.getContext('2d');
            const dialTex = createTexture(gl, dial);
            let dialKey = '';
            function dialTexture() {
                const value = NEEDLE[state.displayMode] ?? 0.08;
                const en = state.language === 'en';
                const key = [value, en, document.fonts.status].join(':');
                if (key === dialKey) return dialTex;
                const angle = t => Math.PI * (1.15 + 0.7 * t);
                const at = (t, r) => [256 + r * Math.cos(angle(t)), 330 + r * Math.sin(angle(t))];
                const label = (text, x, y, size, color) => {
                    ink.font = '700 ' + size + 'px "Noto Sans Oriya", "Plus Jakarta Sans", sans-serif';
                    ink.fillStyle = color;
                    ink.fillText(text, x, y);
                };
                ink.textAlign = 'center';
                ink.textBaseline = 'middle';
                ink.fillStyle = '#f4f3ee';
                ink.fillRect(0, 0, 512, 512);
                const zones = [['DRY', 'ଶୁଖିଲା', '#c0392b'], ['MOIST', 'ଆର୍ଦ୍ର', '#2e8b3e'], ['WET', 'ଓଦା', '#1f6fb2']];
                zones.forEach(([enText, orText, color], i) => {
                    ink.beginPath();
                    ink.arc(256, 330, 165, angle(i / 3), angle((i + 1) / 3));
                    ink.lineWidth = 46;
                    ink.strokeStyle = color;
                    ink.stroke();
                    label(en ? enText : orText, ...at((i + 0.5) / 3, 222), 38, color);
                });
                ink.strokeStyle = '#222';
                for (let i = 0; i <= 12; i++) {
                    ink.beginPath();
                    ink.lineWidth = i % 4 ? 3 : 6;
                    ink.moveTo(...at(i / 12, 118));
                    ink.lineTo(...at(i / 12, 136));
                    ink.stroke();
                }
                ink.beginPath();
                ink.lineWidth = 10;
                ink.lineCap = 'round';
                ink.moveTo(256, 330);
                ink.lineTo(...at(value, 160));
                ink.stroke();
                ink.lineCap = 'butt';
                ink.beginPath();
                ink.arc(256, 330, 20, 0, Math.PI * 2);
                ink.fillStyle = '#222';
                ink.fill();
                label(en ? 'SOIL METER' : 'ମାଟି ମିଟର', 256, 414, 44, '#1a2418');
                gl.bindTexture(gl.TEXTURE_2D, dialTex);
                gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, dial);
                gl.generateMipmap(gl.TEXTURE_2D);
                dialKey = key;
                return dialTex;
            }

            let soilTopTex = null, soilCutTex = null;
            try {
                const [st, sc] = await Promise.all([
                    loadImageFromUrl('assets/images/soil-surface-tex.jpg'),
                    loadImageFromUrl('assets/images/soil-cutaway-tex.jpg')
                ]);
                soilTopTex = createTexture(gl, st);
                soilCutTex = createTexture(gl, sc);
            } catch { /* fallback solid soil colors */ }

            const gpuMeshes = model.meshes.map(m => ({ ...m, gpu: uploadMesh(gl, m) }));
            const soilData = buildSoilGeometry();
            const soilGpu = {
                top: uploadMesh(gl, soilData.top),
                back: uploadMesh(gl, soilData.back),
                front: uploadMesh(gl, soilData.front)
            };

            const whiteTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, whiteTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

            const state = {
                yaw: -0.44,
                pitch: 0.14,
                roll: 0.0,
                zoom: 0.72,
                deviceY: 0.10,
                offsetX: 0.0,
                offsetY: 0.04,
                soilOpacity: 0.0,
                soilY: -0.95,
                cutaway: 0.0,
                displayMode: 'off',
                brightness: 0,
                ledOn: 0,       // 0 = OFF, 1 = ON
                highlight: null
            };

            const compact = matchMedia('(max-width: 1024px)');
            const bounds = model.meshes.flatMap(mesh => meshBounds(mesh.positions).corners);
            const soilBounds = meshBounds(soilData.back.positions).corners;
            const probe = model.meshes.find(mesh => mesh.name === 'Sensor_Probe_03');
            const probeCenter = meshBounds(probe.positions).center;
            let frame, rot;
            let lastAspect = 1.25;
            let destroyed = false;

            function bindMesh(gpu) {
                gl.bindBuffer(gl.ARRAY_BUFFER, gpu.vboPos);
                gl.enableVertexAttribArray(loc.aPos);
                gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

                gl.bindBuffer(gl.ARRAY_BUFFER, gpu.vboNrm);
                gl.enableVertexAttribArray(loc.aNrm);
                gl.vertexAttribPointer(loc.aNrm, 3, gl.FLOAT, false, 0, 0);

                gl.bindBuffer(gl.ARRAY_BUFFER, gpu.vboUv);
                gl.enableVertexAttribArray(loc.aUv);
                gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);

                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.ibo);
            }

            function effectiveScale() {
                // Keep both the device (antenna/probes) and soil block fully inside narrow/portrait viewports
                const fit = Math.min(1.0, lastAspect / 1.08);
                return state.zoom * Math.max(0.58, fit);
            }

            function projectPoint(point) {
                const anchor = point === 'Sensor_Probe_03' ? probeCenter : point;
                const [x, y] = projectLocal(rot, anchor, state.deviceY);
                const clipX = (x + state.offsetX) * (frame.scale / lastAspect);
                const clipY = (y + frame.offset) * frame.scale;
                return [(clipX * 0.5 + 0.5) * 100, (0.5 - clipY * 0.5) * 100];
            }

            function draw(width, height, pixelCap) {
                if (destroyed || !width || !height) return;
                // Cap the backing buffer uniformly so wide/tall screens retain the same framing.
                const dpr = Math.min(window.devicePixelRatio || 1, pixelCap, compact.matches ? 1.75 : 2,
                    1600 / width, 1200 / height);
                const w = Math.round(width * dpr);
                const h = Math.round(height * dpr);
                if (canvas.width !== w || canvas.height !== h) {
                    canvas.width = w;
                    canvas.height = h;
                }
                lastAspect = w / Math.max(1, h);

                gl.viewport(0, 0, w, h);
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

                rot = rotMatrix(state.yaw, state.pitch, state.roll);
                frame = compact.matches
                    ? compactFrame(state, lastAspect, rot, bounds, soilBounds)
                    : { scale: effectiveScale(), offset: state.offsetY, soilRot: rot, opacity: state.soilOpacity };
                gl.uniform2f(loc.uOffset, state.offsetX, frame.offset);
                gl.uniform1f(loc.uScale, frame.scale);
                gl.uniform1f(loc.uAspect, lastAspect);
                gl.activeTexture(gl.TEXTURE0);
                gl.uniform1i(loc.uTex, 0);

                // 1. Soil top & back cutaway
                if (frame.opacity > 0.01) {
                    gl.depthMask(true);
                    gl.uniformMatrix3fv(loc.uRot, false, frame.soilRot);
                    gl.uniform3f(loc.uTranslate, 0.0, state.soilY, 0.0);
                    gl.uniform1f(loc.uMetallic, 0.0);
                    gl.uniform1f(loc.uRoughness, 0.94);
                    gl.uniform1f(loc.uIsDisplay, 0.0);
                    gl.uniform1f(loc.uDisplayOn, 0.0);
                    gl.uniform1f(loc.uIsProbe, 0.0);
                    gl.uniform1f(loc.uIsLed, 0.0);
                    gl.uniform1f(loc.uLedOn, 0.0);
                    gl.uniform1f(loc.uHighlight, 0.0);
                    gl.uniform1f(loc.uAlpha, frame.opacity);

                    gl.bindTexture(gl.TEXTURE_2D, soilTopTex || whiteTex);
                    gl.uniform1f(loc.uHasTex, soilTopTex ? 1.0 : 0.0);
                    gl.uniform3f(loc.uBaseColor, soilTopTex ? 0.95 : 0.42, soilTopTex ? 0.90 : 0.27, soilTopTex ? 0.85 : 0.16);
                    bindMesh(soilGpu.top);
                    gl.drawElements(gl.TRIANGLES, soilGpu.top.count, gl.UNSIGNED_SHORT, 0);

                    gl.bindTexture(gl.TEXTURE_2D, soilCutTex || whiteTex);
                    gl.uniform1f(loc.uHasTex, soilCutTex ? 1.0 : 0.0);
                    gl.uniform3f(loc.uBaseColor, soilCutTex ? 0.92 : 0.36, soilCutTex ? 0.86 : 0.22, soilCutTex ? 0.82 : 0.14);
                    bindMesh(soilGpu.back);
                    gl.drawElements(gl.TRIANGLES, soilGpu.back.count, gl.UNSIGNED_SHORT, 0);
                }

                // 2. All 13 device meshes
                gl.depthMask(true);
                gl.uniformMatrix3fv(loc.uRot, false, rot);
                gl.uniform3f(loc.uTranslate, 0.0, state.deviceY, 0.0);
                gl.uniform1f(loc.uAlpha, 1.0);
                const hlSet = state.highlight ? new Set(Array.isArray(state.highlight) ? state.highlight : [state.highlight]) : null;
                for (const m of gpuMeshes) {
                    const pbr = m.material.pbrMetallicRoughness || {};
                    const bc = pbr.baseColorFactor || [0.7, 0.7, 0.7, 1];
                    const isProbe = m.name.startsWith('Sensor_Probe_');
                    const isLed = m.name === 'Status_LED';
                    const isDial = m.name === 'Digital_Display';
                    gl.bindTexture(gl.TEXTURE_2D, isDial ? dialTexture() : whiteTex);
                    gl.uniform1f(loc.uHasTex, isDial ? 1.0 : 0.0);
                    gl.uniform1f(loc.uIsDisplay, isDial ? 1.0 : 0.0);
                    gl.uniform1f(loc.uDisplayOn, isDial ? 1.0 : 0.0);
                    gl.uniform1f(loc.uLoadingDot, -1.0);
                    gl.uniform1f(loc.uIsProbe, isProbe ? 1.0 : 0.0);
                    gl.uniform1f(loc.uIsLed, isLed ? 1.0 : 0.0);
                    gl.uniform1f(loc.uLedOn, state.ledOn ? 1.0 : 0.0);
                    gl.uniform3f(loc.uBaseColor, bc[0], bc[1], bc[2]);
                    gl.uniform1f(loc.uMetallic, pbr.metallicFactor ?? 0.2);
                    gl.uniform1f(loc.uRoughness, pbr.roughnessFactor ?? 0.5);
                    gl.uniform1f(loc.uHighlight, hlSet && hlSet.has(m.name) ? 1.0 : 0.0);
                    bindMesh(m.gpu);
                    gl.drawElements(gl.TRIANGLES, m.gpu.count, gl.UNSIGNED_SHORT, 0);
                }

                // 3. Soil front wall (fades smoothly during cutaway to reveal probes)
                const frontAlpha = frame.opacity * (1.0 - state.cutaway * 0.90);
                if (frontAlpha > 0.015) {
                    gl.depthMask(frontAlpha > 0.85);
                    gl.uniformMatrix3fv(loc.uRot, false, frame.soilRot);
                    gl.uniform3f(loc.uTranslate, 0.0, state.soilY, 0.0);
                    gl.uniform1f(loc.uMetallic, 0.0);
                    gl.uniform1f(loc.uRoughness, 0.95);
                    gl.uniform1f(loc.uIsDisplay, 0.0);
                    gl.uniform1f(loc.uDisplayOn, 0.0);
                    gl.uniform1f(loc.uIsProbe, 0.0);
                    gl.uniform1f(loc.uIsLed, 0.0);
                    gl.uniform1f(loc.uLedOn, 0.0);
                    gl.uniform1f(loc.uHighlight, 0.0);
                    gl.uniform1f(loc.uAlpha, frontAlpha);
                    gl.bindTexture(gl.TEXTURE_2D, soilCutTex || whiteTex);
                    gl.uniform1f(loc.uHasTex, soilCutTex ? 1.0 : 0.0);
                    gl.uniform3f(loc.uBaseColor, soilCutTex ? 0.92 : 0.36, soilCutTex ? 0.86 : 0.22, soilCutTex ? 0.82 : 0.14);
                    bindMesh(soilGpu.front);
                    gl.drawElements(gl.TRIANGLES, soilGpu.front.count, gl.UNSIGNED_SHORT, 0);
                    gl.depthMask(true);
                }
            }

            canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                destroyed = true;
                onFail?.();
            }, { once: true });

            onReady?.();

            return {
                setState(next, width, height, pixelCap) {
                    Object.assign(state, next);
                    draw(width, height, pixelCap);
                },
                projectPoint,
                getMeshes() {
                    return gpuMeshes.map(m => m.name);
                },
                destroy() {
                    destroyed = true;
                }
            };
        } catch {
            onFail?.();
            return null;
        }
    };
})();
