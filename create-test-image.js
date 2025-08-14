const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

// Create a simple test image with some text
function createTestImage() {
  const width = 800;
  const height = 600;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Fill background
  ctx.fillStyle = '#f0f0f0';
  ctx.fillRect(0, 0, width, height);

  // Add some text
  ctx.fillStyle = '#333';
  ctx.font = '30px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Test Image for Image Extractor', width / 2, 100);
  ctx.font = '20px Arial';
  ctx.fillText('This is a test image containing sample text', width / 2, 150);
  ctx.fillText('and simple shapes for testing the worker.', width / 2, 180);

  // Add some shapes
  ctx.fillStyle = '#ff6b6b';
  ctx.fillRect(200, 250, 100, 100);
  
  ctx.fillStyle = '#4ecdc4';
  ctx.beginPath();
  ctx.arc(500, 300, 50, 0, Math.PI * 2);
  ctx.fill();

  // Save the image
  const out = fs.createWriteStream(path.join(__dirname, 'test-image.jpg'));
  const stream = canvas.createJPEGStream({
    quality: 0.95,
    chromaSubsampling: false
  });
  
  stream.pipe(out);
  
  return new Promise((resolve, reject) => {
    out.on('finish', () => {
      console.log('Test image created: test-image.jpg');
      resolve();
    });
    out.on('error', reject);
  });
}

// Run the function
createTestImage().catch(console.error);
