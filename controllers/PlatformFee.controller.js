import PlatformFee from "../models/PlatformFee.model.js";
import Admin from "../models/Admin.model.js";

// Create or update platform fee
export const createOrUpdatePlatformFeeApi = async (req, res) => {
  const { fees } = req.body;
  const createdAdminId = req.user._id;
  const updatedAdminId = req.user._id;

  const admin = await Admin.findById(createdAdminId);
  if (!admin) {
    return res.status(404).json({ message: "Admin not found." });
  }

  // Use OR for permission check
  const hasCreatePermission = req.user.permission.includes("all") || req.user.permission.includes("create");
  if (!hasCreatePermission) {
    return res.status(403).json({ message: "Admin must have 'all' or 'create' permission to create the platform fee." });
  }

  if (!(await PlatformFee.findOne({}))) {
    try {
      const platformFee = new PlatformFee({
        fees,
        createdAdminId,
        updatedAdminId,
      });

      await platformFee.save();

      return res.status(201).json({
        status: true,
        message: "Platform fee created successfully.",
        platformFee,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "An error occurred while creating the platform fee." });
    }
  }

  if (await PlatformFee.findOne({})) {
    const hasUpdatePermission = req.user.permission.includes("all") || req.user.permission.includes("update");
    if (!hasUpdatePermission) {
      return res.status(403).json({ message: "Admin must have 'all' or 'update' permission to update the platform fee." });
    }

    try {
      const platformFee = await PlatformFee.findOne({});
      platformFee.fees = fees;
      platformFee.updatedAdminId = updatedAdminId;

      await platformFee.save();

      return res.status(200).json({
        status: true,
        message: "Platform fee updated successfully.",
        platformFee,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "An error occurred while updating the platform fee." ,status:false});
    }
  }
};

export const getPlatformFeeApi = async (req, res) => {
  try {
    const platformFee = await PlatformFee.findOne({}).select("-createdAdminId -createdAt -updatedAdminId -updatedAt -__v");

    if (!platformFee) {
      return res.status(200).json({
        status: false,
        message: "Platform fee fetched successfully.",
        data: platformFee,
      });
    }

    return res.status(200).json({
      status: true,
      message: "Platform fee fetched successfully.",
      data: platformFee,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "An error occurred while fetching the platform fee.",status:false });
  }
};
