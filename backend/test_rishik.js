const customerService = require('./services/customerService');

async function testRishikDashboard() {
  const rishikId = '1dc3c0b1-bae5-4939-a3a0-656ea03a9637';
  const data = await customerService.getCustomerDashboardData(rishikId);
  console.log('RISHIK DASHBOARD DATA:');
  console.log('Customer Name:', data.customer.full_name);
  console.log('Assigned Nurse:', data.assignedNurse);
}

testRishikDashboard();
