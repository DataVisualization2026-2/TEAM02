/* Libraries for drawing the reef rock (embedded so the page stays one file): simplex-noise roughens the rock's edge, blobs makes its stones. */
var SimplexNoise = (function () {
"use strict";
/*
 * A fast javascript implementation of simplex noise by Jonas Wagner

Based on a speed-improved simplex noise algorithm for 2D, 3D and 4D in Java.
Which is based on example code by Stefan Gustavson (stegu@itn.liu.se).
With Optimisations by Peter Eastman (peastman@drizzle.stanford.edu).
Better rank ordering method by Stefan Gustavson in 2012.

 Copyright (c) 2024 Jonas Wagner

 Permission is hereby granted, free of charge, to any person obtaining a copy
 of this software and associated documentation files (the "Software"), to deal
 in the Software without restriction, including without limitation the rights
 to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 copies of the Software, and to permit persons to whom the Software is
 furnished to do so, subject to the following conditions:

 The above copyright notice and this permission notice shall be included in all
 copies or substantial portions of the Software.

 THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 SOFTWARE.
 */
// simplex-noise 4.0.3, createNoise2D only (https://github.com/jwagner/simplex-noise.js)
const SQRT3 = Math.sqrt(3.0);
const F2 = 0.5 * (SQRT3 - 1.0);
const G2 = (3.0 - SQRT3) / 6.0;
const fastFloor = (x) => Math.floor(x) | 0;
const grad2 = new Float64Array([1, 1,
    -1, 1,
    1, -1,
    -1, -1,
    1, 0,
    -1, 0,
    1, 0,
    -1, 0,
    0, 1,
    0, -1,
    0, 1,
    0, -1]);
/**
 * Creates a 2D noise function
 * @param random the random function that will be used to build the permutation table
 * @returns {NoiseFunction2D}
 */
function createNoise2D(random = Math.random) {
    const perm = buildPermutationTable(random);
    // precalculating this yields a little ~3% performance improvement.
    const permGrad2x = new Float64Array(perm).map(v => grad2[(v % 12) * 2]);
    const permGrad2y = new Float64Array(perm).map(v => grad2[(v % 12) * 2 + 1]);
    return function noise2D(x, y) {
        // if(!isFinite(x) || !isFinite(y)) return 0;
        let n0 = 0; // Noise contributions from the three corners
        let n1 = 0;
        let n2 = 0;
        // Skew the input space to determine which simplex cell we're in
        const s = (x + y) * F2; // Hairy factor for 2D
        const i = fastFloor(x + s);
        const j = fastFloor(y + s);
        const t = (i + j) * G2;
        const X0 = i - t; // Unskew the cell origin back to (x,y) space
        const Y0 = j - t;
        const x0 = x - X0; // The x,y distances from the cell origin
        const y0 = y - Y0;
        // For the 2D case, the simplex shape is an equilateral triangle.
        // Determine which simplex we are in.
        let i1, j1; // Offsets for second (middle) corner of simplex in (i,j) coords
        if (x0 > y0) {
            i1 = 1;
            j1 = 0;
        } // lower triangle, XY order: (0,0)->(1,0)->(1,1)
        else {
            i1 = 0;
            j1 = 1;
        } // upper triangle, YX order: (0,0)->(0,1)->(1,1)
        // A step of (1,0) in (i,j) means a step of (1-c,-c) in (x,y), and
        // a step of (0,1) in (i,j) means a step of (-c,1-c) in (x,y), where
        // c = (3-sqrt(3))/6
        const x1 = x0 - i1 + G2; // Offsets for middle corner in (x,y) unskewed coords
        const y1 = y0 - j1 + G2;
        const x2 = x0 - 1.0 + 2.0 * G2; // Offsets for last corner in (x,y) unskewed coords
        const y2 = y0 - 1.0 + 2.0 * G2;
        // Work out the hashed gradient indices of the three simplex corners
        const ii = i & 255;
        const jj = j & 255;
        // Calculate the contribution from the three corners
        let t0 = 0.5 - x0 * x0 - y0 * y0;
        if (t0 >= 0) {
            const gi0 = ii + perm[jj];
            const g0x = permGrad2x[gi0];
            const g0y = permGrad2y[gi0];
            t0 *= t0;
            // n0 = t0 * t0 * (grad2[gi0] * x0 + grad2[gi0 + 1] * y0); // (x,y) of grad3 used for 2D gradient
            n0 = t0 * t0 * (g0x * x0 + g0y * y0);
        }
        let t1 = 0.5 - x1 * x1 - y1 * y1;
        if (t1 >= 0) {
            const gi1 = ii + i1 + perm[jj + j1];
            const g1x = permGrad2x[gi1];
            const g1y = permGrad2y[gi1];
            t1 *= t1;
            // n1 = t1 * t1 * (grad2[gi1] * x1 + grad2[gi1 + 1] * y1);
            n1 = t1 * t1 * (g1x * x1 + g1y * y1);
        }
        let t2 = 0.5 - x2 * x2 - y2 * y2;
        if (t2 >= 0) {
            const gi2 = ii + 1 + perm[jj + 1];
            const g2x = permGrad2x[gi2];
            const g2y = permGrad2y[gi2];
            t2 *= t2;
            // n2 = t2 * t2 * (grad2[gi2] * x2 + grad2[gi2 + 1] * y2);
            n2 = t2 * t2 * (g2x * x2 + g2y * y2);
        }
        // Add contributions from each corner to get the final noise value.
        // The result is scaled to return values in the interval [-1,1].
        return 70.0 * (n0 + n1 + n2);
    };
}
/**
 * Builds a random permutation table.
 * This is exported only for (internal) testing purposes.
 * Do not rely on this export.
 * @private
 */
function buildPermutationTable(random) {
    const tableSize = 512;
    const p = new Uint8Array(tableSize);
    for (let i = 0; i < tableSize / 2; i++) {
        p[i] = i;
    }
    for (let i = 0; i < tableSize / 2 - 1; i++) {
        const r = i + ~~(random() * (256 - i));
        const aux = p[i];
        p[i] = p[r];
        p[r] = aux;
    }
    for (let i = 256; i < tableSize; i++) {
        p[i] = p[i - 256];
    }
    return p;
}
return { createNoise2D: createNoise2D };
})();
/* blobs 2.2.0, v2 build, unchanged (https://github.com/g-harel/blobs)

MIT License

Copyright (c) Gabriel Harel

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
!function(n,t){"object"==typeof exports&&"undefined"!=typeof module?t(exports):"function"==typeof define&&define.amd?define(["exports"],t):t((n=n||self).blobs2={})}(this,function(n){"use strict";function i(n){var t,e,r,o,i=function(n){for(var t=2166136261,e=0;e<n.length;e++)t=Math.imul(t^n.charCodeAt(e),16777619);return function(){return t+=t<<13,t^=t>>>7,t+=t<<3,t^=t>>>17,(t+=t<<5)>>>0}}(n);return t=i(),e=i(),r=i(),o=i(),function(){var n=(t>>>=0)+(e>>>=0)|0;return t=e^e>>>9,e=(r>>>=0)+(r<<3)|0,r=(r=r<<21|r>>>11)+(n=n+(o=1+(o>>>=0)|0)|0)|0,(n>>>0)/4294967296}}function o(n){return{x:n.x,y:n.y,handleIn:t({},n.handleIn),handleOut:t({},n.handleOut)}}function r(e,r){for(var n=function(n){function t(n){return o(e[c(n,e.length)])}r({curr:o(e[n]),index:n,sibling:t,prev:function(){return t(n-1)},next:function(){return t(n+1)}})},t=0;t<e.length;t++)n(t)}function u(n,t){var e=[];return r(n,function(n){e.push(t(n))}),e}function a(n,t){return{x:n.x+t.length*Math.cos(t.angle),y:n.y+t.length*Math.sin(t.angle)}}function f(n,l){return u(n,function(n){var t,e,r,o,i,u=n.curr,a=n.next,s=n.prev,f=(t=s(),e=a(),r=e.x-t.x,o=-e.y+t.y,(i=Math.atan2(o,r))<0?Math.abs(i):2*Math.PI-i);return{x:u.x,y:u.y,handleIn:{angle:f+Math.PI,length:l*d(u,s())},handleOut:{angle:f,length:l*d(u,a())}}})}function s(n){var t=i(String(n.seed)),e=1/(1+n.randomness/10),r=function(n,t){for(var e=2*Math.PI/n,r=[],o=0;o<n;o++){var i=t(),u=Math.sin(o*e),a=Math.cos(o*e);r.push({x:.5+u*i,y:.5+a*i,handleIn:{angle:0,length:0},handleOut:{angle:0,length:0}})}var s=4/3*Math.tan(e/4)/Math.sin(e/2)/2;return f(r,s)}(3+n.extraPoints,function(){return(e+t()*(1-e))/2}),o=n.size;return u(r,function(n){var t=n.curr;return t.x*=o,t.y*=o,t.handleIn.length*=o,t.handleOut.length*=o,t})}function l(n,t,e){var r=typeof t;if("number"===r&&isNaN(t)&&(r="NaN"),"object"===r&&null===t&&(r="null"),!e.includes(r))throw'"'+n+'" should have type "'+e.join("|")+'" but was "'+r+'".'}function h(n){l("blobOptions",n,["object"]);var t=n.seed,e=n.extraPoints,r=n.randomness,o=n.size;if(l("blobOptions.seed",t,["string","number"]),l("blobOptions.extraPoints",e,["number"]),e<0)throw'blobOptions.extraPoints is invalid "'+e+'".';if(l("blobOptions.randomness",r,["number"]),r<0)throw'blobOptions.randomness is invalid "'+r+'".';if(l("blobOptions.size",o,["number"]),o<0)throw'blobOptions.size is invalid "'+o+'".'}var t=function(){return(t=Object.assign||function(n){for(var t,e=1,r=arguments.length;e<r;e++)for(var o in t=arguments[e])Object.prototype.hasOwnProperty.call(t,o)&&(n[o]=t[o]);return n}).apply(this,arguments)},c=function(n,t){return(n%t+t)%t},d=function(n,t){return Math.sqrt(Math.pow(n.x-t.x,2)+Math.pow(n.y-t.y,2))},v=function(n){try{h(n)}catch(n){throw"(blobs2): "+n}return t=s(n),i="M"+t[0].x+","+t[0].y,r(t,function(n){var t=n.curr,e=(0,n.next)(),r=a(t,t.handleOut),o=a(e,e.handleIn);i+="C"+r.x+","+r.y+","+o.x+","+o.y+","+e.x+","+e.y}),i;var t,i};n.canvasPath=function(n,e){void 0===e&&(e={});try{h(n),function(n){if(l("canvasOptions",n,["object","undefined"]),n){var t=n.offsetX,e=n.offsetY;l("canvasOptions.offsetX",t,["number","undefined"]),l("canvasOptions.offsetY",e,["number","undefined"])}}(e)}catch(n){throw"(blobs2): "+n}return t=u(s(n),function(n){var t=n.curr;return t.x+=e.offsetX||0,t.y+=e.offsetY||0,t}),i=new Path2D,t.length<1||(i.moveTo(t[0].x,t[0].y),r(t,function(n){var t=n.curr,e=(0,n.next)(),r=a(t,t.handleOut),o=a(e,e.handleIn);i.bezierCurveTo(r.x,r.y,o.x,o.y,e.x,e.y)})),i;var t,i},n.svg=function(n,t){void 0===t&&(t={});try{h(n),function(n){if(l("svgOptions",n,["object","undefined"]),n){var t=n.fill,e=n.stroke,r=n.strokeWidth;l("svgOptions.fill",t,["string","undefined"]),l("svgOptions.stroke",e,["string","undefined"]),l("svgOptions.strokeWidth",r,["number","undefined"])}}(t)}catch(n){throw"(blobs2): "+n}var e=v(n),r=Math.floor(n.size),o=void 0===t.fill?"#ec576b":t.fill;return('\n<svg width="'+r+'" height="'+r+'" viewBox="0 0 '+r+" "+r+'" xmlns="http://www.w3.org/2000/svg">\n    <path stroke="'+(void 0===t.stroke?"none":t.stroke)+'" stroke-width="'+(void 0===t.strokeWidth?0:t.strokeWidth)+'" fill="'+o+'" d="'+e+'"/>\n</svg>').trim()},n.svgPath=v,Object.defineProperty(n,"__esModule",{value:!0})});
