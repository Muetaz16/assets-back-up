import * as requestService from './src/services/request.service.js';

async function test() {
  const requests = await requestService.getAllRequests();
  console.log('Total Requests:', requests.length);
  if (requests.length > 0) {
    const items = requests[0].items;
    console.log('Items in first request:', items.length);
    items.forEach(item => {
      console.log(`Item: ${item.itemDescription}, isInStock: ${item.isInStock} (type: ${typeof item.isInStock})`);
    });
  }
}

test().catch(console.error);
