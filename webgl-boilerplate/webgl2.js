/**
 * Creates and compiles a shader.
 * @param {!WebGL2RenderingContext} gl The WebGL context.
 * @param {GLenum} type The type of shader, VERTEX_SHADER or FRAGMENT_SHADER.
 * @param {string} source The GLSL source code for shader.
 * @return {!WebGLShader} The shader.
 */
function createShader(gl, type, source) {
  if (type != gl.VERTEX_SHADER || type != gl.FRAGMENT_SHADER) {
    throw new Error(`unknown shader type: ${type}`);
  }
  var shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  var success = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
  if (!success) {
    throw new Error("compile shader error: " + gl.getShaderInfoLog(shader));
  }
  return shader;
}

/**
 * Creates a program from 2 shaders.
 * @param {!WebGL2RenderingContext} gl The WebGL context.
 * @param {!WebGLShader} vertexShader The vertex shader.
 * @param {!WebGLShader} fragmentShader The fragment shader.
 * @return {WebGLProgram}
 */
function createProgram(gl, vertexShader, fragmentShader) {
  var program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  var success = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!success) {
    throw new Error("program link error: " + gl.getProgramInfoLog(program));
  }
  return program;
}
