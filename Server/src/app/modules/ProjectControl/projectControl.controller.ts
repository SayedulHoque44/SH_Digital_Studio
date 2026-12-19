import httpStatus from "http-status";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { ProjectControlServices } from "./projectControl.service";

const getProjectControls = catchAsync(async (req, res) => {
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Project controls retrieved",
    data: await ProjectControlServices.getProjectControlsFromDB(),
  });
});

const getSingleProjectControl = catchAsync(async (req, res) => {
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Project control retrieved",
    data: await ProjectControlServices.getSingleProjectControlFromDB(req.params.id),
  });
});

const createProjectControl = catchAsync(async (req, res) => {
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Project control created",
    data: await ProjectControlServices.createProjectControlIntoDB(req.body),
  });
});

const updateProjectControl = catchAsync(async (req, res) => {
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Project control updated",
    data: await ProjectControlServices.updateProjectControlIntoDB(req.params.id, req.body),
  });
});

const deleteProjectControl = catchAsync(async (req, res) => {
  await ProjectControlServices.deleteProjectControlFromDB(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Project control deleted",
    data: null,
  });
});

export const ProjectControlControllers = {
  getProjectControls,
  getSingleProjectControl,
  createProjectControl,
  updateProjectControl,
  deleteProjectControl,
};
