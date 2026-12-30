
import mongoose from "mongoose";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import OrganizationMember from "../models/OrganizationMember.js";
import AppError from "../utils/AppError.js";

type MemberRole = "admin" | "manager" | "employee";
type MemberStatus = "active" | "suspended";

interface AddMemberInput {userId: string;organizationId: string;role: MemberRole;}
interface UpdateMemberInput {role?: MemberRole;status?: MemberStatus;}

const verifyOrganizationAdmin = async (organizationId: string,actorId: string) => {
  if (
    !mongoose.isValidObjectId(organizationId) ||
    !mongoose.isValidObjectId(actorId)
  ) {throw new AppError("Invalid ID supplied", 400);}

  const membership = await OrganizationMember.findOne({
    organization: organizationId,
    user: actorId,
    status: "active",
    role: { $in: ["owner", "admin"] }
  });

  if (!membership) {
    throw new AppError("You are not authorized to manage this organization",403);
  }

  return membership;
};

// Any active member can see who is in the organization. Changing members
// still needs an owner or admin.
const verifyOrganizationMember = async (organizationId: string,actorId: string) => {
  if (
    !mongoose.isValidObjectId(organizationId) ||
    !mongoose.isValidObjectId(actorId)
  ) {throw new AppError("Invalid ID supplied", 400);}

  const membership = await OrganizationMember.exists({
    organization: organizationId,
    user: actorId,
    status: "active"
  });

  if (!membership) {
    throw new AppError("You are not an active member of this organization",403);
  }
};

export const addOrganizationMember = async (data: AddMemberInput,actorId: string) => {
  await verifyOrganizationAdmin(data.organizationId, actorId);

  const [user, organization] = await Promise.all([User.findById(data.userId),Organization.findById(data.organizationId)]);
  if (!user) {throw new AppError("User not found", 404);}

  if (!organization) {throw new AppError("Organization not found", 404);}

  const existing = await OrganizationMember.findOne({
    organization: data.organizationId,
    user: data.userId
  });

  if (existing) {
    throw new AppError("User is already a member of this organization",409);
  }

  try {
    return await OrganizationMember.create({organization: data.organizationId,user: data.userId,role: data.role,addedBy: actorId});
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new AppError( "User is already a member of this organization", 409);
    }

    throw error;
  }
};


export const getOrganizationMembers = async (
  organizationId: string,
  actorId: string
) => {
  await verifyOrganizationMember(organizationId, actorId);

  const organization = await Organization.findById(organizationId);

  if (!organization) {
    throw new AppError("Organization not found", 404);
  }

  return OrganizationMember.find({
    organization: organizationId
  })
    .populate("user", "name email role")
    .populate("addedBy", "name email")
    .sort({ createdAt: -1 });
};


export const getOrganizationMemberById = async (
  organizationId: string,
  memberId: string,
  actorId: string
) => {
  await verifyOrganizationMember(organizationId, actorId);

  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError("Invalid member ID", 400);
  }

  const member = await OrganizationMember.findOne({
    _id: memberId,
    organization: organizationId
  })
    .populate("user", "name email role")
    .populate("addedBy", "name email");

  if (!member) {
    throw new AppError("Organization member not found", 404);
  }

  return member;
};


export const updateOrganizationMember = async (
  organizationId: string,
  memberId: string,
  data: UpdateMemberInput,
  actorId: string
) => {const actorMembership = await verifyOrganizationAdmin(organizationId,actorId );

  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError("Invalid member ID", 400);
  }

  const member = await OrganizationMember.findOne({
    _id: memberId,
    organization: organizationId
  });

  if (!member) {
    throw new AppError("Organization member not found", 404);
  }

  
  if (member.role === "owner") {
    throw new AppError(
      "Organization owner cannot be modified here",
      403
    );
  }

  
  if (member.role === "admin" && actorMembership.role !== "owner") {
    throw new AppError(
      "Only the organization owner can modify an admin",
      403
    );
  }

  if (data.role === "admin" && actorMembership.role !== "owner") {
    throw new AppError(
      "Only the organization owner can assign admin role",
      403
    );
  }

  member.set(data);

  await member.save();

  return member;
};


export const removeOrganizationMember = async (
  organizationId: string,
  memberId: string,
  actorId: string
) => {
  const actorMembership = await verifyOrganizationAdmin(
    organizationId,
    actorId
  );

  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError("Invalid member ID", 400);
  }

  const member = await OrganizationMember.findOne({
    _id: memberId,
    organization: organizationId
  });

  if (!member) {
    throw new AppError("Organization member not found", 404);
  }

  if (member.role === "owner") {
    throw new AppError(
      "Organization owner cannot be removed",
      403
    );
  }

  if (member.role === "admin" && actorMembership.role !== "owner") {
    throw new AppError(
      "Only the organization owner can remove an admin",
      403
    );
  }

  await member.deleteOne();

  return member;
};
