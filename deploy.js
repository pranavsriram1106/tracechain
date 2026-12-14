const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const Factory = await hre.ethers.getContractFactory("TraceChain");
  const chain = await Factory.deploy();
  await chain.waitForDeployment();

  const address = await chain.getAddress();
  console.log("TraceChain deployed to:", address);
  console.log("Admin (deployer):", await chain.admin());
  console.log("Paste this address into the web app (frontend/index.html).");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
