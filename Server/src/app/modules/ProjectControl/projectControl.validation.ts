import { z } from "zod";
import { idParams, objectId, optionalText, text } from "../shared/shared.validation";

export const PROJECT_CONTROL_MESSAGE_MAX = 300;

const fields = {
  name: text(120).min(2, "Please enter a project name"),
  clientProject: objectId.nullable().optional(),
  clientEnabled: z.boolean().optional(),
  serverEnabled: z.boolean().optional(),
  message: optionalText(PROJECT_CONTROL_MESSAGE_MAX),
};

const createProjectControlSchema = z.object({
  body: z.object(fields),
});

// Partial: a toggle sends only `{ clientEnabled }` or `{ serverEnabled }`
const updateProjectControlSchema = z.object({
  params: idParams,
  body: z.object(fields).partial(),
});

export const ProjectControlValidations = {
  createProjectControlSchema,
  updateProjectControlSchema,
};
