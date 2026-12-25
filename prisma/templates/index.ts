import type { Template } from './types';
import names from './templates.json';
import { blank } from './blank';
import { portfolio } from './portfolio';
import { restaurant } from './restaurant';
import { shop } from './shop';
import { blog } from './blog';

// To add one: create the file, import it here and describe it in templates.json
// (create-brix-app shows that list).
export const templates: Record<keyof typeof names, Template> = { blank, portfolio, restaurant, shop, blog };
export const templateNames = names;
