// One shared toJSON transform: expose "id" instead of "_id" and hide "__v".
export const toJSONOptions = {
  virtuals: true,
  versionKey: false,
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
};
