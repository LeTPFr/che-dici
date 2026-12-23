import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Chemins relatifs : le site marche à la racine d'un domaine comme sous /nom-du-depot/.
export default defineConfig({ base: './', plugins: [react()] });
