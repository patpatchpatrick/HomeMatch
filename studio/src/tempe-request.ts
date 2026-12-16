// The local screenshot rehearsal sends the exact JSON shown on the MCP slide.
export const request = `{
  "cities": [{"city":"Tempe","state":"AZ"}],
  "criteria": [
    {"field":"price","operator":"lte","value":650000,"importance":"required"},
    {"field":"bedrooms","operator":"gte","value":3,"importance":"required"},
    {"field":"park","operator":"lte","value":0.5,"importance":"high"},
    {"field":"bedrooms","operator":"gte","value":4,"importance":"medium","proxyFor":"office space"}
  ]
}`;
