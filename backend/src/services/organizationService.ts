
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import AppError from "../utils/AppError.js";
import OrganizationMember from "../models/OrganizationMember.js";

interface CreateOrganizationInput {name: string;industry: string;website?: string;createdBy: string;}

interface UpdateOrganizationInput {name?: string;industry?: string;
  website?: string;
  status?: "active" | "inactive";
}

const generateSlug = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");


export const createOrganization = async (
  data: CreateOrganizationInput
) => {
  const slug = generateSlug(data.name);

  const existing = await Organization.findOne({ slug });

  if (existing) {
    throw new AppError(
      "An organization with this name already exists",
      409
    );
  }

  const organization = await Organization.create({
    name: data.name,
    slug,
    industry: data.industry,
    website: data.website ?? null,
    createdBy: new mongoose.Types.ObjectId(data.createdBy)
  });

  
  await OrganizationMember.create({
    organization: organization._id,
    user: data.createdBy,
    role: "owner",
    status: "active",
    addedBy: data.createdBy
  });

  return organization;
};




// Every signed-in user belongs to every active organization. Members who were
// already added keep their role, and suspended members stay suspended.
export const joinActiveOrganizations = async (userId: string) => {
  const organizations = await Organization.find({ status: "active" }).select("_id");

  if (organizations.length === 0) return;

  try {
    await OrganizationMember.bulkWrite(
      organizations.map((organization) => ({
        updateOne: {
          filter: { organization: organization._id, user: new mongoose.Types.ObjectId(userId) },
          update: {
            $setOnInsert: {
              role: "employee" as const,
              status: "active" as const,
              addedBy: new mongoose.Types.ObjectId(userId)
            }
          },
          upsert: true
        }
      })),
      { ordered: false }
    );
  } catch (error) {
    // Two requests added the same membership at once: it exists.
    if ((error as { code?: number }).code !== 11000) throw error;
  }
};

export const getAllOrganizations = async () => {
  return Organization.find()
    .populate("createdBy", "name email role")
    .sort({ createdAt: -1 });
};

export const getOrganizationById = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid organization ID", 400);
  }

  const organization = await Organization.findById(id)
    .populate("createdBy", "name email role");

  if (!organization) {
    throw new AppError("Organization not found", 404);
  }

  return organization;
};

export const updateOrganization = async (id: string,data: UpdateOrganizationInput) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid organization ID", 400);
  }

  const updateData: UpdateOrganizationInput & { slug?: string;} = { ...data };

  if (data.name) {const newSlug = generateSlug(data.name);

    const duplicate = await Organization.findOne({slug: newSlug,_id: { $ne: id }});
    if (duplicate) {
      throw new AppError( "Another organization already uses this name",409);
    }

    updateData.slug = newSlug;
  }

  const organization = await Organization.findByIdAndUpdate(
    id,
    updateData,
    {
      new: true,
      runValidators: true
    }
  );

  if (!organization) {
    throw new AppError("Organization not found", 404);
  }

  return organization;
};
