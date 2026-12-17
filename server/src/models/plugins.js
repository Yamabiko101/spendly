// Shared schema settings.

/**
 * How documents look in API responses:
 * "id" (string) instead of "_id", and no "__v".
 * Fields listed in `hidden` are removed (for example passwordHash).
 */
export function toJsonPlugin(schema, { hidden = [] } = {}) {
  schema.set('toJSON', {
    versionKey: false,
    transform(_doc, ret) {
      if (ret._id !== undefined) {
        ret.id = String(ret._id);
        delete ret._id;
      }
      for (const field of hidden) delete ret[field];
      return ret;
    },
  });
}
