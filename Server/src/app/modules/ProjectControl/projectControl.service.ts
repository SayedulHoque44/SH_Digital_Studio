import httpStatus from "http-status";
import AppError from "../../error/AppError";
import { ClientProjectModel } from "../ClientProject/clientProject.model";
import { TProjectControlPayload } from "./projectControl.interface";
import { ProjectControlModel } from "./projectControl.model";

/*
 * Project Control: remote on/off switches for client sites.
 * Admin CRUD here; the public status read goes through public.mappers.ts and
 * returns only the switches (never the linked client project).
 */

const LINKED_FIELDS = "name status";

const assertClientProjectExists = async (id?: string | null) => {
  if (!id) return;
  const exists = await ClientProjectModel.exists({ _id: id });
  if (!exists) throw new AppError(httpStatus.BAD_REQUEST, "The linked client project does not exist");
};

const getProjectControlsFromDB = async () =>
  ProjectControlModel.find().sort({ name: 1 }).populate("clientProject", LINKED_FIELDS).lean();

const getSingleProjectControlFromDB = async (id: string) => {
  const control = await ProjectControlModel.findById(id).populate("clientProject", LINKED_FIELDS).lean();
  if (!control) throw new AppError(httpStatus.NOT_FOUND, "Project control not found");
  return control;
};

const createProjectControlIntoDB = async (payload: TProjectControlPayload) => {
  await assertClientProjectExists(payload.clientProject);
  const created = await ProjectControlModel.create(payload);
  return getSingleProjectControlFromDB(String(created._id));
};

const updateProjectControlIntoDB = async (id: string, payload: TProjectControlPayload) => {
  await assertClientProjectExists(payload.clientProject);
  const updated = await ProjectControlModel.findByIdAndUpdate(id, { $set: payload }, { new: true, runValidators: true });
  if (!updated) throw new AppError(httpStatus.NOT_FOUND, "Project control not found");
  return getSingleProjectControlFromDB(id);
};

const deleteProjectControlFromDB = async (id: string) => {
  const deleted = await ProjectControlModel.findByIdAndDelete(id);
  if (!deleted) throw new AppError(httpStatus.NOT_FOUND, "Project control not found");
};

// Public status read: only the fields the mapper whitelists
const getProjectControlStatusFromDB = async (id: string) =>
  ProjectControlModel.findById(id).select("clientEnabled serverEnabled message").lean();

export const ProjectControlServices = {
  getProjectControlsFromDB,
  getSingleProjectControlFromDB,
  createProjectControlIntoDB,
  updateProjectControlIntoDB,
  deleteProjectControlFromDB,
  getProjectControlStatusFromDB,
};
