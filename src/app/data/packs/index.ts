import type { ShopPack, ShopTypeId } from "../types.ts";
import { bakery } from "./bakery.ts";
import { dairy } from "./dairy.ts";
import { fruitveg } from "./fruitveg.ts";
import { general } from "./general.ts";
import { hardware } from "./hardware.ts";
import { kirana } from "./kirana.ts";
import { medical } from "./medical.ts";
import { mobile } from "./mobile.ts";
import { stationery } from "./stationery.ts";

export const PACKS: Record<ShopTypeId, ShopPack> = {
  kirana,
  stationery,
  medical,
  hardware,
  mobile,
  bakery,
  dairy,
  fruitveg,
  general,
};

export const PACK_ORDER: ShopTypeId[] = ["kirana", "stationery", "medical", "hardware", "mobile", "bakery", "dairy", "fruitveg", "general"];
