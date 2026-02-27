const hre = require("hardhat");

async function main() {
  // We define an inactivity period (e.g., 30 days in seconds)
  const inactivityPeriod = 30 * 24 * 60 * 60; 

  // Get the contract factory
  const Inheritance = await hre.ethers.getContractFactory("Inheritance");
  
  // Deploy the contract
  const inheritance = await Inheritance.deploy(inactivityPeriod);

  // Wait for deployment to finish
  await inheritance.waitForDeployment();

  console.log("----------------------------------------------------");
  console.log(`Inheritance Protocol deployed to: ${await inheritance.getAddress()}`);
  console.log("----------------------------------------------------");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});