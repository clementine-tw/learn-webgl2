var vertexShaderSource = `#version 300 es

// An attribute is an input (in) to a
// vertex shader.
// It will receive data from a buffer.
in vec2 a_position;

uniform vec2 u_resolution;

void main() {

  // convert the position from pixels to 0.0 to 1.0
  vec2 zeroToOne = a_position / u_resolution;
  
  // convert from 0->1 to 0->2
  vec2 zeroToTwo = zeroToOne * 2.0;

  // convert from 0->2 to -1->1 (clip space)
  vec2 clipSpace = zeroToTwo - 1.0;

  // gl_Position is a special variable
  // a vertex shader is responsible for
  // setting.
  // In clipspace the bottom left -1,-1.
  // We need to flip y coordinate to get more
  // traditional top left corner.
  gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
}
`;

var fragmentShaderSource = `#version 300 es

// shaders don't have a defualt precision so
// we need to pick one. highp means high precision
precision highp float;

// we need to declare an output for fragment
// shader
out vec4 outColor;

uniform vec4 u_color;

void main() {
  // just set the output to a constant
  outColor = u_color;
}
`;

/**
 * @param {WebGL2RenderingContext} gl
 * @param {GLenum} type
 * @param {string} source
 * @return {WebGLSahder|null}
 */
function createShader(gl, type, source) {
  var shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  var success = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
  if (success) {
    return shader;
  }
  console.log(gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
}

/**
 * @param {WebGL2RenderingContext} gl
 * @param {WebGLShader} vertexShader
 * @param {WebGLShader} fragmentShader
 * @return {WebGLProgram|null}
 */
function createProgram(gl, vertexShader, fragmentShader) {
  var program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  var success = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (success) {
    return program;
  }
  console.log(gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
}

/**
 * Fills the buffer with the values that define a rectangle
 * @param {WebGL2RenderingContext} gl
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 */
function setRectangle(gl, x, y, width, height) {
  var x1 = x;
  var x2 = x + width;
  var y1 = y;
  var y2 = y + height;
  var positions = [x1, y1, x2, y1, x1, y2, x1, y2, x2, y1, x2, y2];
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
}

/**
 * Returns a random integer from 0 to range-1
 * @param {number} range
 * @returns {number}
 */
function randomInt(range) {
  return Math.floor(Math.random() * range);
}

function main() {
  /** @type {HTMLCanvasElement} */
  var canvas = document.querySelector("#c");

  /** @type {WebGL2RenderingContext|null} */
  var gl = canvas.getContext("webgl2");

  if (!gl) {
    alert("no webgl2 context");
    return;
  }

  /** @type {WebGLShader|null} */
  var vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);

  /** @type {WebGLShader|null} */
  var fragmentShader = createShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShaderSource,
  );

  var program = createProgram(gl, vertexShader, fragmentShader);

  // look up u_resolution uniform location
  var resolutionUniformLocation = gl.getUniformLocation(
    program,
    "u_resolution",
  );

  // look up u_color uniform location
  var colorUniformLocation = gl.getUniformLocation(program, "u_color");

  // we need to get the attribute location we have
  // decalred in vertex shader
  var positionAttributeLocation = gl.getAttribLocation(program, "a_position");

  // create a buffer to set data
  var positionBuffer = gl.createBuffer();

  // bind it to ARRAY_BUFFER (likely ARRAY_BUFFER = positionBuffer)
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  // 2 triangles
  var positions = [10, 20, 80, 20, 10, 40, 10, 40, 80, 20, 80, 40];

  // put data in that buffer by referencing it through the bind point.
  // data will be copied to positionBuffer because we bind them above.
  // gl.STATIC_DRAW is a hint to WebGL about how we will use the data,
  // it tells WegGL we are not likely to change this data much
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

  // we need to tell the attribute how to get data from buffer

  // 1. we need to create a collection of attribute state
  // called Vertex Array Object (VAO)
  var vao = gl.createVertexArray();

  // 2. make it the one we're currently working with
  gl.bindVertexArray(vao);

  // 3. turn the attribute on
  gl.enableVertexAttribArray(positionAttributeLocation);

  // we need to specify how to pull the data out

  // 2 components per iteration
  var size = 2;
  // the data is 32 bits float
  var type = gl.FLOAT;
  // don't normalize the data
  var normalize = false;
  // move forward size * sizeof(type) each iteration to get
  // the next position
  var stride = 0;
  // start at the begining of the buffer
  var offset = 0;

  gl.vertexAttribPointer(
    positionAttributeLocation,
    size,
    type,
    normalize,
    stride,
    offset,
  );

  // clip space to screen space
  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

  // clear canvas
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  // choose program
  gl.useProgram(program);
  // pass in the canvas resolution so we can convert from pixels
  // to clipspace in the shader
  gl.uniform2f(resolutionUniformLocation, gl.canvas.width, gl.canvas.height);
  // Bind the attribute/buffer set we want.
  gl.bindVertexArray(vao);

  // gl.TRIANGLES tells WebGL to run fragment shader
  // every 3 vertex shader iteration (a triangle drawed)
  var primitiveType = gl.TRIANGLES;
  var offset = 0;
  // run 3 vertex shader iteration
  var count = 6;

  // draw rectangles in random places
  for (var i = 0; i < 50; i++) {
    setRectangle(
      gl,
      randomInt(100),
      randomInt(100),
      randomInt(100),
      randomInt(100),
    );
    gl.uniform4f(
      colorUniformLocation,
      Math.random(),
      Math.random(),
      Math.random(),
      1,
    );
    gl.drawArrays(primitiveType, offset, count);
  }
}

main();
