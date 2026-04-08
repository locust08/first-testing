export const PROJECT_NAME_PLACEHOLDER = "<PROJECT_NAME>" as const;
export const PROJECT_SLUG_PLACEHOLDER = "<PROJECT_SLUG>" as const;

export const LEADS_RESOURCE_NAME = `leads_${PROJECT_SLUG_PLACEHOLDER}` as const;
export const QUALIFIED_LEADS_TABLE_NAME = `public."${LEADS_RESOURCE_NAME}"` as const;
