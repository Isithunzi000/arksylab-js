import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sha256, hmacSha256, scrypt, poly1305,
  chacha20, chacha20Poly1305Encrypt, chacha20Poly1305Decrypt,
} from '../src/crypto.js';

const hex = (b) => Buffer.from(b).toString('hex');
const unhex = (s) => new Uint8Array(Buffer.from(s, 'hex'));

test('sha256 empty and abc', () => {
  assert.equal(hex(sha256(new Uint8Array(0))),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(hex(sha256(new TextEncoder().encode('abc'))),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('hmac-sha256 rfc4231 test case 1', () => {
  const key = new Uint8Array(20).fill(0x0b);
  const msg = new TextEncoder().encode('Hi There');
  assert.equal(hex(hmacSha256(key, msg)),
    'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7');
});

test('scrypt rfc7914 vectors', () => {
  const v1 = scrypt(new Uint8Array(0), new Uint8Array(0), { N: 16, r: 1, p: 1, dkLen: 64 });
  assert.equal(hex(v1),
    '77d6576238657b203b19ca42c18a0497f16b4844e3074ae8dfdffa3fede21442' +
    'fcd0069ded0948f8326a753a0fc81f17e8d3e0fb2e0d3628cf35e20c38d18906');
  const v2 = scrypt(new TextEncoder().encode('password'),
    new TextEncoder().encode('NaCl'), { N: 1024, r: 8, p: 16, dkLen: 64 });
  assert.equal(hex(v2),
    'fdbabe1c9d3472007856e7190d01e9fe7c6ad7cbc8237830e77376634b373162' +
    '2eaf30d92e22a3886ff109279d9830dac727afb94a83ee6d8360cbdfa2cc0640');
});

test('chacha20 rfc8439 section 2.4.2', () => {
  const key = unhex('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f');
  const nonce = unhex('000000000000004a00000000');
  const pt = new TextEncoder().encode(
    'Ladies and Gentlemen of the class of \'99: If I could offer you only one tip for the future, sunscreen would be it.');
  const expected =
    '6e2e359a2568f98041ba0728dd0d6981e97e7aec1d4360c20a27afccfd9fae0b' +
    'f91b65c5524733ab8f593dabcd62b3571639d624e65152ab8f530c359f0861d8' +
    '07ca0dbf500d6a6156a38e088a22b65e52bc514d16ccf806818ce91ab7793736' +
    '5af90bbf74a35be6b40b8eedf2785e42874d';
  assert.equal(hex(chacha20(key, nonce, pt, 1)), expected);
});

test('poly1305 rfc8439 section 2.5.2', () => {
  const key = unhex('85d6be7857556d337f4452fe42d506a8' +
    '0103808afb0db2fd4abff6af4149f51b');
  const msg = new TextEncoder().encode('Cryptographic Forum Research Group');
  assert.equal(hex(poly1305(msg, key)),
    'a8061dc1305136c6c22b8baf0c0127a9');
});

test('chacha20-poly1305 rfc8439 section 2.8.2', () => {
  const key = unhex('808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9f');
  const nonce = unhex('070000004041424344454647');
  const aad = unhex('50515253c0c1c2c3c4c5c6c7');
  const pt = new TextEncoder().encode(
    'Ladies and Gentlemen of the class of \'99: If I could offer you only one tip for the future, sunscreen would be it.');
  const out = chacha20Poly1305Encrypt(key, nonce, pt, aad);
  const expectedCt =
    'd31a8d34648e60db7b86afbc53ef7ec2a4aded51296e08fea9e2b5a736ee62d6' +
    '3dbea45e8ca9671282fafb69da92728b1a71de0a9e060b2905d6a5b67ecd3b3' +
    '692ddbd7f2d778b8c9803aee328091b58fab324e4fad675945585808b4831d7' +
    'bc3ff4def08e4b7a9de576d26586cec64b6116';
  const expectedTag = '1ae10b594f09e26a7e902ecbd0600691';
  assert.equal(hex(out.slice(0, -16)), expectedCt);
  assert.equal(hex(out.slice(-16)), expectedTag);
  const back = chacha20Poly1305Decrypt(key, nonce, out, aad);
  assert.deepEqual(back, pt);
});

test('aead tamper detection (bit flip in tag and in ciphertext)', () => {
  const key = new Uint8Array(32).fill(7);
  const nonce = new Uint8Array(12).fill(3);
  const pt = new TextEncoder().encode('arkadia payload');
  const out = chacha20Poly1305Encrypt(key, nonce, pt);
  const bad1 = out.slice(); bad1[out.length - 1] ^= 1;
  assert.equal(chacha20Poly1305Decrypt(key, nonce, bad1), null);
  const bad2 = out.slice(); bad2[0] ^= 1;
  assert.equal(chacha20Poly1305Decrypt(key, nonce, bad2), null);
});

test('aead wrong key and wrong nonce fail closed', () => {
  const key = new Uint8Array(32).fill(7);
  const nonce = new Uint8Array(12).fill(3);
  const out = chacha20Poly1305Encrypt(key, nonce, new TextEncoder().encode('x'));
  const wk = new Uint8Array(32).fill(8);
  assert.equal(chacha20Poly1305Decrypt(wk, nonce, out), null);
  const wn = new Uint8Array(12).fill(4);
  assert.equal(chacha20Poly1305Decrypt(key, wn, out), null);
});
