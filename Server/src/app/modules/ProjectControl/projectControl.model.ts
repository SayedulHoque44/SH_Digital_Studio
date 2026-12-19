import { Schema, model } from "mongoose";
import { TProjectControl } from "./projectControl.interface";

const projectControlSchema = new Schema<TProjectControl>(
  {
    name: { type: String, required: true, trim: true },
    clientProject: { type: Schema.Types.ObjectId, ref: "ClientProject", default: null },
    clientEnabled: { type: Boolean, default: true },
    serverEnabled: { type: Boolean, default: true },
    message: { type: String, trim: true },
  },
  { timestamps: true },
);

projectControlSchema.index({ name: 1 });

export const ProjectControlModel = model<TProjectControl>("ProjectControl", projectControlSchema);
