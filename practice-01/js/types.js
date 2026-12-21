"use strict";

const value1 = "8" + 2;
console.log('"8" + 2 →', value1, typeof value1);

const value2 = "8" - 2;
console.log('"8" - 2 →', value2, typeof value2);

const value3 = Number("8") + 2;
console.log('Number("8") + 2 →', value3, typeof value3);

const value4 = "12" > "3";
console.log('"12" > "3" →', value4, typeof value4);

const value5 = 12 === "12";
console.log('12 === "12" →', value5, typeof value5);

const value6 = Number("");
console.log('Number("") →', value6, typeof value6);

const value7 = Number("text");
console.log('Number("text") →', value7, typeof value7);

const value8 = Boolean("false");
console.log('Boolean("false") →', value8, typeof value8);

const value9 = typeof null;
console.log('typeof null →', value9, typeof value9);

const value10 = typeof NaN;
console.log('typeof NaN →', value10, typeof value10);
