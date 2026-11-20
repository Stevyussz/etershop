import { getGameBrandsWithConfigs } from "./actions";
import GameBrandingClient from "./GameBrandingClient";

export const dynamic = "force-dynamic";

export default async function AdminGamesPage() {
  const brands = await getGameBrandsWithConfigs();

  return <GameBrandingClient initialBrands={brands} />;
}
