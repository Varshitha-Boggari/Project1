import https from 'https';

function searchUnsplash(query: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=10`;
    
    https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          if (res.statusCode !== 200) {
            reject(new Error(`Status code: ${res.statusCode}`));
            return;
          }
          const json = JSON.parse(data);
          resolve(json);
        } catch (e: any) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function main() {
  const terms = ["ghee", "capsicum", "lentils", "paneer"];
  
  for (const term of terms) {
    console.log(`\n--- Searching for: ${term} ---`);
    try {
      const result = await searchUnsplash(term);
      const results = result.results || [];
      console.log(`Found ${results.length} results.`);
      
      for (let i = 0; i < Math.min(5, results.length); i++) {
        const photo = results[i];
        console.log(`[${i+1}] ID: ${photo.id}`);
        console.log(`    Description: ${photo.description || photo.alt_description}`);
        console.log(`    URL: https://images.unsplash.com/${photo.id}?w=600&auto=format&fit=crop&q=80`);
      }
    } catch (e: any) {
      console.error(`Error searching for ${term}:`, e.message);
    }
  }
}

main();
