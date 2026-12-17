// Senior Dev approach: Safe DOM selection with guards and unbiased cryptographic random generation
const generateTokenButton = document.getElementById('generateToken');
const generatedToken = document.getElementById('generatedToken');

if (generateTokenButton && generatedToken) {
  generateTokenButton.addEventListener('click', () => {
    const range = 900000; // 6-digit range (from 100000 to 999999)
    const limit = Math.floor(0x100000000 / range) * range;
    const randomValue = new Uint32Array(1);
    let value;

    // Eliminate modulo bias using cryptographic random values
    do {
      window.crypto.getRandomValues(randomValue);
      value = randomValue[0];
    } while (value >= limit);

    generatedToken.textContent = String(100000 + (value % range));
    generatedToken.hidden = false;
  });
}