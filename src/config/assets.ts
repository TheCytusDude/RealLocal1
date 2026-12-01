export interface SceneAssetConfig {
  chapterIndex: number;
  id: string;
  name: string;
  baseImage: string;
  depthCutout?: string;
  focalPointDesktop: string; // e.g. '50% 20%'
  focalPointTablet: string;  // <= 820px
  focalPointMobile: string;  // <= 480px
  colorWash: string;         // Hex or rgba color wash overlay
  colorWashOpacity: number;
}

export const ASSETS: {
  scenes: SceneAssetConfig[];
  pineGradientFallback: string;
  sealLetter: string;
} = {
  pineGradientFallback: 'linear-gradient(135deg, #13201d 0%, #1c302c 60%, #2a4741 100%)',
  sealLetter: 'R',
  scenes: [
    {
      chapterIndex: 1,
      id: 'arrival',
      name: 'Arrival & Misty Hoan Kiem',
      baseImage: '/assets/aistudio/hero_arrival.jpg',
      depthCutout: '',
      focalPointDesktop: 'center top',
      focalPointTablet: '50% 15%',
      focalPointMobile: '50% 10%',
      colorWash: '#13201d',
      colorWashOpacity: 0.35
    },
    {
      chapterIndex: 2,
      id: 'dishes',
      name: 'Dishes of the Guild Streets',
      baseImage: '/assets/aistudio/scene_dishes.jpg',
      depthCutout: '',
      focalPointDesktop: 'center center',
      focalPointTablet: '50% 40%',
      focalPointMobile: '50% 30%',
      colorWash: '#8fa28c',
      colorWashOpacity: 0.18
    },
    {
      chapterIndex: 3,
      id: 'map',
      name: 'District Map Radar',
      baseImage: '/assets/aistudio/scene_map.jpg',
      depthCutout: '',
      focalPointDesktop: 'center center',
      focalPointTablet: '50% 50%',
      focalPointMobile: '50% 50%',
      colorWash: '#13201d',
      colorWashOpacity: 0.25
    },
    {
      chapterIndex: 4,
      id: 'reviews',
      name: 'Public Community Ledger',
      baseImage: '/assets/aistudio/scene_ledger.jpg',
      depthCutout: '',
      focalPointDesktop: 'center top',
      focalPointTablet: '50% 25%',
      focalPointMobile: '50% 20%',
      colorWash: '#f5f0e4',
      colorWashOpacity: 0.12
    },
    {
      chapterIndex: 5,
      id: 'how-it-works',
      name: 'Heritage Protocol',
      baseImage: '/assets/aistudio/scene_protocol.jpg',
      depthCutout: '',
      focalPointDesktop: 'center bottom',
      focalPointTablet: '50% 60%',
      focalPointMobile: '50% 50%',
      colorWash: '#13201d',
      colorWashOpacity: 0.3
    }
  ]
};
