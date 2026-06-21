import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

itemSchema.set("toJSON", {
  virtuals: true,
  transform(document, returnedDocument) {
    returnedDocument.id = String(returnedDocument._id);
    delete returnedDocument._id;
    return returnedDocument;
  },
});

itemSchema.set("toObject", {
  virtuals: true,
  transform(document, returnedDocument) {
    returnedDocument.id = String(returnedDocument._id);
    delete returnedDocument._id;
    return returnedDocument;
  },
});

export default mongoose.model("Item", itemSchema);
