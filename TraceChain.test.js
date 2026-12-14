const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TraceChain", function () {
  let chain, admin, maker, distributor, stranger;

  beforeEach(async function () {
    [admin, maker, distributor, stranger] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("TraceChain");
    chain = await Factory.deploy();
    await chain.waitForDeployment();
    await chain.connect(admin).approveManufacturer(maker.address);
  });

  describe("deployment and approval", function () {
    it("makes the deployer the admin", async function () {
      expect(await chain.admin()).to.equal(admin.address);
    });

    it("lets the admin approve a manufacturer", async function () {
      expect(await chain.approvedManufacturers(maker.address)).to.equal(true);
      expect(await chain.approvedManufacturers(stranger.address)).to.equal(false);
    });

    it("emits ManufacturerApproved", async function () {
      await expect(chain.approveManufacturer(distributor.address))
        .to.emit(chain, "ManufacturerApproved")
        .withArgs(distributor.address);
    });

    it("rejects approval from a non-admin", async function () {
      await expect(chain.connect(maker).approveManufacturer(stranger.address)).to.be.revertedWith("Not admin");
    });
  });

  describe("registerProduct", function () {
    it("registers a product and sets the manufacturer as owner", async function () {
      await expect(chain.connect(maker).registerProduct(1001)).to.emit(chain, "ProductRegistered");
      const [manufacturer, owner, createdAt, count] = await chain.getProduct(1001);
      expect(manufacturer).to.equal(maker.address);
      expect(owner).to.equal(maker.address);
      expect(createdAt).to.be.gt(0n);
      expect(count).to.equal(0n);
    });

    it("rejects an unapproved registrant", async function () {
      await expect(chain.connect(stranger).registerProduct(2002)).to.be.revertedWith("Not an approved manufacturer");
    });

    it("rejects a duplicate ID", async function () {
      await chain.connect(maker).registerProduct(1001);
      await expect(chain.connect(maker).registerProduct(1001)).to.be.revertedWith("Product already registered");
    });

    it("rejects a duplicate ID from a different approved manufacturer", async function () {
      await chain.approveManufacturer(distributor.address);
      await chain.connect(maker).registerProduct(1001);
      await expect(chain.connect(distributor).registerProduct(1001)).to.be.revertedWith("Product already registered");
    });
  });

  describe("transferProduct", function () {
    beforeEach(async function () {
      await chain.connect(maker).registerProduct(1001);
    });

    it("transfers ownership and records the handoff", async function () {
      await expect(chain.connect(maker).transferProduct(1001, distributor.address))
        .to.emit(chain, "ProductTransferred");
      const [, owner, , count] = await chain.getProduct(1001);
      expect(owner).to.equal(distributor.address);
      expect(count).to.equal(1n);

      const history = await chain.getHistory(1001);
      expect(history.length).to.equal(1);
      expect(history[0].from).to.equal(maker.address);
      expect(history[0].to).to.equal(distributor.address);
      expect(history[0].timestamp).to.be.gt(0n);
    });

    it("builds a multi-step chain of custody", async function () {
      await chain.connect(maker).transferProduct(1001, distributor.address);
      await chain.connect(distributor).transferProduct(1001, stranger.address);
      const history = await chain.getHistory(1001);
      expect(history.length).to.equal(2);
      expect(history[1].from).to.equal(distributor.address);
      expect(history[1].to).to.equal(stranger.address);
    });

    it("rejects a transfer by a non-owner (theft attempt)", async function () {
      await expect(chain.connect(stranger).transferProduct(1001, stranger.address)).to.be.revertedWith("Not the owner");
    });

    it("rejects the previous owner transferring again", async function () {
      await chain.connect(maker).transferProduct(1001, distributor.address);
      await expect(chain.connect(maker).transferProduct(1001, stranger.address)).to.be.revertedWith("Not the owner");
    });

    it("rejects an unknown product", async function () {
      await expect(chain.connect(maker).transferProduct(9999, distributor.address)).to.be.revertedWith("Product not found");
    });

    it("rejects the zero address", async function () {
      await expect(chain.connect(maker).transferProduct(1001, ethers.ZeroAddress)).to.be.revertedWith("Invalid address");
    });

    it("rejects a self-transfer", async function () {
      await expect(chain.connect(maker).transferProduct(1001, maker.address)).to.be.revertedWith("Cannot transfer to yourself");
    });
  });

  describe("verification (read-only)", function () {
    it("reverts for a missing product in getProduct", async function () {
      await expect(chain.getProduct(9999)).to.be.revertedWith("Product not found");
    });

    it("reverts for a missing product in getHistory", async function () {
      await expect(chain.getHistory(9999)).to.be.revertedWith("Product not found");
    });

    it("returns an empty history for a fresh product", async function () {
      await chain.connect(maker).registerProduct(1001);
      const history = await chain.getHistory(1001);
      expect(history.length).to.equal(0);
    });

    it("lets anyone read a product", async function () {
      await chain.connect(maker).registerProduct(1001);
      const [manufacturer] = await chain.connect(stranger).getProduct(1001);
      expect(manufacturer).to.equal(maker.address);
    });
  });
});
