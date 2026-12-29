/**
 * The sample user the person has picked. Kept between visits, and every
 * screen that reads it updates when it changes.
 */
import { createStore } from "@/lib/store";

export const sessionUser = createStore<number | null>("session-user", () => null);
