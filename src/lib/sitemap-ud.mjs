// Tyske sider, der ikke skal i sitemappet: farvesiderne (canonical på skabet i natur) og takkesiden efter et køb.
export const SITEMAP_UD = (side) => /\/de\/standardspinde\/(danke|[a-z0-9-]+-(weiss|gruen|blau|rotbraun|dunkelbraun))\/$/.test(side);
