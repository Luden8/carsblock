/**
 * Плитки карты. По умолчанию публичный сервер OpenStreetMap: он годится для демо,
 * а не для боевой нагрузки (https://operations.osmfoundation.org/policies/tiles/).
 */
export const mapTileUrl = () => process.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
