declare module "sanitize-html" {
  type Tag = {
    tag: string;
    attribs: Record<string, string>;
  };

  type Options = {
    allowedTags?: string[];
    allowedAttributes?: Record<string, string[]>;
    allowedSchemes?: string[];
    allowedSchemesByTag?: Record<string, string[]>;
    allowedStyles?: Record<string, Record<string, RegExp[]>>;
    allowProtocolRelative?: boolean;
    exclusiveFilter?: (frame: Tag) => boolean;
  };

  function sanitize(dirty: string, options?: Options): string;
  export default sanitize;
}
