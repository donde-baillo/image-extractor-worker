const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
require('dotenv').config();

async function testImageProcessing(imagePath) {
  try {
    // Read the image file
    const imageBuffer = fs.readFileSync(imagePath);
    
    // Get the service URL from environment or use default
    const workerUrl = process.env.WORKER_URL || 'http://localhost:8787';
    
    console.log(`Sending image to worker at ${workerUrl}...`);
    
    // Send the image to the worker
    const response = await fetch(`${workerUrl}/extract`, {
      method: 'POST',
      body: imageBuffer,
      headers: {
        'Content-Type': 'image/jpeg', // Adjust based on your image type
      },
    });
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Error from worker: ${response.status} - ${error}`);
    }
    
    const result = await response.json();
    console.log('Response from worker:');
    console.log(JSON.stringify(result, null, 2));
    
    return result;
  } catch (error) {
    console.error('Test failed:', error);
    throw error;
  }
}

// Get image path from command line or use default
const imagePath = process.argv[2] || path.join(__dirname, 'test-image.jpg');

// Run the test
testImageProcessing(imagePath)
  .then(() => console.log('Test completed successfully'))
  .catch(() => process.exit(1));
