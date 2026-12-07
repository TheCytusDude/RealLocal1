import { useEffect, useRef } from 'react';

interface WebGLFluidBackgroundProps {
  className?: string;
}

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

// Botanical Hoàn Kiếm fluid palette (subtle watercolor-ink tones over warm ivory)
const FLUID_PALETTE: ColorRGB[] = [
  { r: 0.0, g: 0.667, b: 0.424 }, // Moss Bright #00aa6c
  { r: 0.0, g: 0.478, b: 0.294 }, // Moss #007a4b
  { r: 0.812, g: 0.518, b: 0.0 }, // Warm Amber #cf8400
  { r: 0.345, g: 0.87, b: 0.608 }, // Mint Leaf #58de9b
  { r: 0.78, g: 0.44, b: 0.32 } // Warm Terracotta
];

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

export function WebGLFluidBackground({ className = '' }: WebGLFluidBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;

    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const contextParams: WebGLContextAttributes = {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power'
    };

    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    let isWebGL2 = false;

    try {
      const gl2 = canvas.getContext('webgl2', contextParams) as WebGL2RenderingContext | null;
      if (gl2) {
        gl = gl2;
        isWebGL2 = true;
      } else {
        gl = (canvas.getContext('webgl', contextParams) ||
          canvas.getContext('experimental-webgl', contextParams)) as WebGLRenderingContext | null;
      }
    } catch {
      gl = null;
    }

    if (!gl) return;

    // Detect software WebGL renderers (e.g., headless SwiftShader) to throttle resolution safely
    let isSoftwareRenderer = false;
    try {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
        isSoftwareRenderer = /swiftshader|llvmpipe|software|mesa/i.test(renderer);
      }
    } catch {
      isSoftwareRenderer = false;
    }

    // Resolve supported floating-point texture format for fluid FBOs
    let halfFloatTexType: number = gl.UNSIGNED_BYTE;
    let rgbaFormat: { internalFormat: number; format: number } | null = null;
    let rgFormat: { internalFormat: number; format: number } | null = null;
    let rFormat: { internalFormat: number; format: number } | null = null;
    let supportLinearFiltering = false;

    if (isWebGL2) {
      const gl2 = gl as WebGL2RenderingContext;
      const colorFloatExt = gl2.getExtension('EXT_color_buffer_float');
      supportLinearFiltering = Boolean(gl2.getExtension('OES_texture_float_linear'));
      if (colorFloatExt) {
        halfFloatTexType = gl2.HALF_FLOAT;
        rgbaFormat = { internalFormat: gl2.RGBA16F, format: gl2.RGBA };
        rgFormat = { internalFormat: gl2.RG16F, format: gl2.RG };
        rFormat = { internalFormat: gl2.R16F, format: gl2.RED };
      } else {
        halfFloatTexType = gl2.UNSIGNED_BYTE;
        rgbaFormat = { internalFormat: gl2.RGBA, format: gl2.RGBA };
        rgFormat = { internalFormat: gl2.RGBA, format: gl2.RGBA };
        rFormat = { internalFormat: gl2.RGBA, format: gl2.RGBA };
      }
    } else {
      const halfFloat = gl.getExtension('OES_texture_half_float');
      supportLinearFiltering = Boolean(gl.getExtension('OES_texture_half_float_linear'));
      if (halfFloat) {
        halfFloatTexType = halfFloat.HALF_FLOAT_OES;
      }
      rgbaFormat = { internalFormat: gl.RGBA, format: gl.RGBA };
      rgFormat = { internalFormat: gl.RGBA, format: gl.RGBA };
      rFormat = { internalFormat: gl.RGBA, format: gl.RGBA };
    }

    const supportRenderTextureFormat = (
      internalFormat: number,
      format: number,
      type: number
    ): boolean => {
      if (!gl) return false;
      const texture = gl.createTexture();
      if (!texture) return false;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);

      const fbo = gl.createFramebuffer();
      if (!fbo) {
        gl.deleteTexture(texture);
        return false;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(texture);
      return status === gl.FRAMEBUFFER_COMPLETE;
    };

    if (
      !rgbaFormat ||
      !supportRenderTextureFormat(rgbaFormat.internalFormat, rgbaFormat.format, halfFloatTexType)
    ) {
      // Fallback cleanly to UNSIGNED_BYTE if half-float FBO is unsupported
      halfFloatTexType = gl.UNSIGNED_BYTE;
      rgbaFormat = { internalFormat: gl.RGBA, format: gl.RGBA };
      rgFormat = { internalFormat: gl.RGBA, format: gl.RGBA };
      rFormat = { internalFormat: gl.RGBA, format: gl.RGBA };
      if (!supportRenderTextureFormat(rgbaFormat.internalFormat, rgbaFormat.format, halfFloatTexType)) {
        return;
      }
    }

    const filterMode = supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

    // Compile shader helper
    const compileShader = (type: number, source: string): WebGLShader | null => {
      if (!gl) return null;
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const createProgram = (vsSource: string, fsSource: string) => {
      if (!gl) return null;
      const vs = compileShader(gl.VERTEX_SHADER, vsSource);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
      if (!vs || !fs) return null;
      const program = gl.createProgram();
      if (!program) return null;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return null;
      }
      const uniforms: Record<string, WebGLUniformLocation | null> = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(program, i);
        if (info) {
          uniforms[info.name] = gl.getUniformLocation(program, info.name);
        }
      }
      return {
        program,
        uniforms,
        bind: () => gl?.useProgram(program)
      };
    };

    const baseVertexShader = `
      precision highp float;
      attribute vec2 aPosition;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform vec2 texelSize;
      void main () {
        vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.0);
        vR = vUv + vec2(texelSize.x, 0.0);
        vT = vUv + vec2(0.0, texelSize.y);
        vB = vUv - vec2(0.0, texelSize.y);
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

    const clearShader = `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      uniform sampler2D uTexture;
      uniform float value;
      void main () {
        gl_FragColor = value * texture2D(uTexture, vUv);
      }
    `;

    const displayShader = `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uTexture;
      void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;
        float a = clamp(max(c.r, max(c.g, c.b)) * 0.34, 0.0, 0.24);
        gl_FragColor = vec4(c, a);
      }
    `;

    const splatShader = `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uTarget;
      uniform float aspectRatio;
      uniform vec3 color;
      uniform vec2 point;
      uniform float radius;
      void main () {
        vec2 p = vUv - point.xy;
        p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        vec3 base = texture2D(uTarget, vUv).xyz;
        gl_FragColor = vec4(base + splat, 1.0);
      }
    `;

    const advectionShader = `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uVelocity;
      uniform sampler2D uSource;
      uniform vec2 texelSize;
      uniform float dt;
      uniform float dissipation;
      void main () {
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = texture2D(uSource, coord);
        float decay = 1.0 + dissipation * dt;
        gl_FragColor = result / decay;
      }
    `;

    const divergenceShader = `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uVelocity, vL).x;
        float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y;
        float B = texture2D(uVelocity, vB).y;
        vec2 C = texture2D(uVelocity, vUv).xy;
        if (vL.x < 0.0) { L = -C.x; }
        if (vR.x > 1.0) { R = -C.x; }
        if (vT.y > 1.0) { T = -C.y; }
        if (vB.y < 0.0) { B = -C.y; }
        float div = 0.5 * (R - L + T - B);
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
      }
    `;

    const curlShader = `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uVelocity, vL).y;
        float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x;
        float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B;
        gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
      }
    `;

    const vorticityShader = `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uVelocity;
      uniform sampler2D uCurl;
      uniform float curl;
      uniform float dt;
      void main () {
        float L = texture2D(uCurl, vL).x;
        float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x;
        float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;
        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        force *= curl * C;
        force.y *= -1.0;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity += force * dt;
        velocity = min(max(velocity, -1000.0), 1000.0);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `;

    const pressureShader = `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uDivergence;
      void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + B + T - divergence) * 0.25;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
      }
    `;

    const gradientSubtractShader = `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `;

    const clearProgram = createProgram(baseVertexShader, clearShader);
    const displayProgram = createProgram(baseVertexShader, displayShader);
    const splatProgram = createProgram(baseVertexShader, splatShader);
    const advectionProgram = createProgram(baseVertexShader, advectionShader);
    const divergenceProgram = createProgram(baseVertexShader, divergenceShader);
    const curlProgram = createProgram(baseVertexShader, curlShader);
    const vorticityProgram = createProgram(baseVertexShader, vorticityShader);
    const pressureProgram = createProgram(baseVertexShader, pressureShader);
    const gradientSubtractProgram = createProgram(baseVertexShader, gradientSubtractShader);

    if (
      !clearProgram ||
      !displayProgram ||
      !splatProgram ||
      !advectionProgram ||
      !divergenceProgram ||
      !curlProgram ||
      !vorticityProgram ||
      !pressureProgram ||
      !gradientSubtractProgram
    ) {
      return;
    }

    // Full-screen quad setup
    const quadVBO = gl.createBuffer();
    const quadIBO = gl.createBuffer();
    if (!quadVBO || !quadIBO) return;

    gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadIBO);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const blit = (target: FBO | null) => {
      if (!gl) return;
      if (target == null) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else {
        gl.viewport(0, 0, target.width, target.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };

    const createFBO = (
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      param: number
    ): FBO => {
      const texture = gl!.createTexture()!;
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, param);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, param);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

      const fbo = gl!.createFramebuffer()!;
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, texture, 0);
      gl!.viewport(0, 0, w, h);
      gl!.clear(gl!.COLOR_BUFFER_BIT);

      return {
        texture,
        fbo,
        width: w,
        height: h,
        texelSizeX: 1.0 / w,
        texelSizeY: 1.0 / h,
        attach: (id: number) => {
          gl!.activeTexture(gl!.TEXTURE0 + id);
          gl!.bindTexture(gl!.TEXTURE_2D, texture);
          return id;
        }
      };
    };

    const createDoubleFBO = (
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      param: number
    ): DoubleFBO => {
      let fbo1 = createFBO(w, h, internalFormat, format, type, param);
      let fbo2 = createFBO(w, h, internalFormat, format, type, param);
      return {
        width: w,
        height: h,
        texelSizeX: fbo1.texelSizeX,
        texelSizeY: fbo1.texelSizeY,
        get read() {
          return fbo1;
        },
        set read(value) {
          fbo1 = value;
        },
        get write() {
          return fbo2;
        },
        set write(value) {
          fbo2 = value;
        },
        swap() {
          const temp = fbo1;
          fbo1 = fbo2;
          fbo2 = temp;
        }
      };
    };

    const deleteFBO = (f: FBO) => {
      gl?.deleteFramebuffer(f.fbo);
      gl?.deleteTexture(f.texture);
    };

    const getResolution = (resolution: number) => {
      const rect = canvas.getBoundingClientRect();
      const aspectRatio = Math.max(0.5, (rect.width || 1) / (rect.height || 1));
      const min = Math.round(resolution);
      const max = Math.round(resolution * aspectRatio);
      return rect.width > rect.height ? { width: max, height: min } : { width: min, height: max };
    };

    const config = {
      SIM_RESOLUTION: isSoftwareRenderer ? 64 : 112,
      DYE_RESOLUTION: isSoftwareRenderer ? 128 : 256,
      DENSITY_DISSIPATION: 1.6,
      VELOCITY_DISSIPATION: 0.4,
      PRESSURE: 0.75,
      PRESSURE_ITERATIONS: isSoftwareRenderer ? 6 : 14,
      CURL: 20,
      SPLAT_RADIUS: 0.24,
      SPLAT_FORCE: 4200
    };

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        return true;
      }
      return false;
    };

    resizeCanvas();

    const simRes = getResolution(config.SIM_RESOLUTION);
    const dyeRes = getResolution(config.DYE_RESOLUTION);

    const dye = createDoubleFBO(
      dyeRes.width,
      dyeRes.height,
      rgbaFormat.internalFormat,
      rgbaFormat.format,
      halfFloatTexType,
      filterMode
    );
    const velocity = createDoubleFBO(
      simRes.width,
      simRes.height,
      rgFormat!.internalFormat,
      rgFormat!.format,
      halfFloatTexType,
      filterMode
    );
    const divergence = createFBO(
      simRes.width,
      simRes.height,
      rFormat!.internalFormat,
      rFormat!.format,
      halfFloatTexType,
      gl.NEAREST
    );
    const curlFbo = createFBO(
      simRes.width,
      simRes.height,
      rFormat!.internalFormat,
      rFormat!.format,
      halfFloatTexType,
      gl.NEAREST
    );
    const pressure = createDoubleFBO(
      simRes.width,
      simRes.height,
      rFormat!.internalFormat,
      rFormat!.format,
      halfFloatTexType,
      gl.NEAREST
    );

    let colorIndex = 0;
    const nextColor = (): ColorRGB => {
      const c = FLUID_PALETTE[colorIndex % FLUID_PALETTE.length];
      colorIndex++;
      return c;
    };

    const splat = (x: number, y: number, dx: number, dy: number, color: ColorRGB) => {
      if (!gl) return;
      splatProgram.bind();
      gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
      gl.uniform1f(splatProgram.uniforms.aspectRatio, canvas.width / Math.max(1, canvas.height));
      gl.uniform2f(splatProgram.uniforms.point, x, y);
      gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0.0);
      gl.uniform1f(
        splatProgram.uniforms.radius,
        (config.SPLAT_RADIUS / 100.0) * (canvas.width > canvas.height ? canvas.width / canvas.height : 1)
      );
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
      gl.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
      blit(dye.write);
      dye.swap();
    };

    const step = (dt: number) => {
      if (!gl) return;
      gl.disable(gl.BLEND);

      curlProgram.bind();
      gl.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(curlFbo);

      vorticityProgram.bind();
      gl.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(vorticityProgram.uniforms.uCurl, curlFbo.attach(1));
      gl.uniform1f(vorticityProgram.uniforms.curl, config.CURL);
      gl.uniform1f(vorticityProgram.uniforms.dt, dt);
      blit(velocity.write);
      velocity.swap();

      divergenceProgram.bind();
      gl.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(divergence);

      clearProgram.bind();
      gl.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
      gl.uniform1f(clearProgram.uniforms.value, config.PRESSURE);
      blit(pressure.write);
      pressure.swap();

      pressureProgram.bind();
      gl.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
      for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
        gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
        blit(pressure.write);
        pressure.swap();
      }

      gradientSubtractProgram.bind();
      gl.uniform2f(
        gradientSubtractProgram.uniforms.texelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(gradientSubtractProgram.uniforms.uPressure, pressure.read.attach(0));
      gl.uniform1i(gradientSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      advectionProgram.bind();
      gl.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      const velocityId = velocity.read.attach(0);
      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
      gl.uniform1i(advectionProgram.uniforms.uSource, velocityId);
      gl.uniform1f(advectionProgram.uniforms.dt, dt);
      gl.uniform1f(advectionProgram.uniforms.dissipation, config.VELOCITY_DISSIPATION);
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
      gl.uniform1f(advectionProgram.uniforms.dissipation, config.DENSITY_DISSIPATION);
      blit(dye.write);
      dye.swap();
    };

    const render = () => {
      if (!gl) return;
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.BLEND);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      displayProgram.bind();
      gl.uniform1i(displayProgram.uniforms.uTexture, dye.read.attach(0));
      blit(null);
    };

    // Initial calm ambient watercolor bursts
    splat(0.28, 0.62, 180, 90, FLUID_PALETTE[0]);
    splat(0.72, 0.45, -160, 110, FLUID_PALETTE[2]);

    // If user prefers reduced motion, draw one static fluid wash and return
    if (prefersReducedMotion) {
      step(0.016);
      render();
      return () => {
        deleteFBO(dye.read);
        deleteFBO(dye.write);
        deleteFBO(velocity.read);
        deleteFBO(velocity.write);
        deleteFBO(divergence);
        deleteFBO(curlFbo);
        deleteFBO(pressure.read);
        deleteFBO(pressure.write);
        gl?.deleteBuffer(quadVBO);
        gl?.deleteBuffer(quadIBO);
      };
    }

    const pointer = {
      prevX: 0.5,
      prevY: 0.5,
      hasMoved: false,
      activeColor: nextColor()
    };

    const handlePointerMove = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (clientY < rect.top || clientY > rect.bottom || clientX < rect.left || clientX > rect.right) {
        return;
      }
      const x = (clientX - rect.left) / rect.width;
      const y = 1.0 - (clientY - rect.top) / rect.height;

      if (!pointer.hasMoved) {
        pointer.prevX = x;
        pointer.prevY = y;
        pointer.hasMoved = true;
        pointer.activeColor = nextColor();
        return;
      }

      const dx = (x - pointer.prevX) * config.SPLAT_FORCE;
      const dy = (y - pointer.prevY) * config.SPLAT_FORCE;
      pointer.prevX = x;
      pointer.prevY = y;

      if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        splat(x, y, dx, dy, pointer.activeColor);
      }
    };

    const onMouseMove = (e: MouseEvent) => handlePointerMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) handlePointerMove(touch.clientX, touch.clientY);
    };
    const onPointerDown = () => {
      pointer.activeColor = nextColor();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let ambientTimer = 0;
    const minFrameMs = isSoftwareRenderer ? 65 : 16;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastTime = now;
        return;
      }
      const elapsed = now - lastTime;
      if (elapsed < minFrameMs) return;

      const dt = Math.min(elapsed / 1000, 0.033);
      lastTime = now;
      resizeCanvas();

      // Gentle ambient drift every ~4.5s so fluid feels organically alive even before pointer hover
      ambientTimer += dt;
      if (ambientTimer > 4.5) {
        ambientTimer = 0;
        const sx = 0.2 + Math.random() * 0.6;
        const sy = 0.25 + Math.random() * 0.5;
        const angle = Math.random() * Math.PI * 2;
        splat(sx, sy, Math.cos(angle) * 260, Math.sin(angle) * 260, nextColor());
      }

      step(dt);
      render();
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerdown', onPointerDown);
      deleteFBO(dye.read);
      deleteFBO(dye.write);
      deleteFBO(velocity.read);
      deleteFBO(velocity.write);
      deleteFBO(divergence);
      deleteFBO(curlFbo);
      deleteFBO(pressure.read);
      deleteFBO(pressure.write);
      gl?.deleteBuffer(quadVBO);
      gl?.deleteBuffer(quadIBO);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="webgl-fluid-bg"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
