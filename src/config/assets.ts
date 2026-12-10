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
      baseImage: 'https://lh3.googleusercontent.com/grass-cs/AL4_8Wg9YCfGMPmlzVxU03_PCr-E6DlIiwQ5nU4UKc4K3qknUkkJQpuizmmqyoQAuNj8U2CBujfTUeKCA0P9MCdH19EFLxvE723vYVohZge_qWAq3cFlEng_zLdr4pNcCAurBO_kI1d9pJi2YhY=w800-h500-k-no',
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
      baseImage: 'https://lh3.googleusercontent.com/grass-cs/AABkmLdhI3iaGuVCObP8zFXX6L_VL4X9xvwCzJkGovo-psPL3-4hVzYF_TWjdcCLhvlsXho5scJw881NSTidtBAttcK69NXWy0060m6ndzdpkcUwGDgKjMAYBmQulSLL2yFXMl4WVH_YVg=w800-h500-k-no',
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
      baseImage: 'https://lh3.googleusercontent.com/grass-cs/AL4_8WgFwCVlsbL05cem4Co-wD874yAH5GyuicOmU_LAAhrDG01ghKi0uAC5Q5bYHcVqe3hxY1XpdufmPD1s8pnXJv_m-DbwfpxgyaR3AFIsj1GKxde03dr6ETau-yyaFLy73F2cDIpqJmjZWjpS=w800-h500-k-no',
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
      baseImage: 'https://lh3.googleusercontent.com/grass-cs/AABkmLdU-afCDBHbctDml3iobk8IJanEjVqP92DdC0dlictoC0G32vi6oRz3tpwJ50i7otmDlRK7hYZBruw2PTvRLt1GISUh92v_k2lxADt3mzhRKwzkdSZ1WLD7IE1G9ylxy3KYULiBBA=w800-h500-k-no',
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
      baseImage: 'https://lh3.googleusercontent.com/grass-cs/AABkmLeeGy6KLNct5ggoNQ4lTOxtWEySNUtcfIzqramn99SdyzE3LnEeJ7NjceEujh2jKy5c3bUr5HJrcnnM6UvNITwbWOq7yiaJBRW_I-8uLDQk3Qy6z5dNTZvWwGWdCIvUh5FI1scY_TjYOosw=w800-h500-k-no',
      depthCutout: '',
      focalPointDesktop: 'center bottom',
      focalPointTablet: '50% 60%',
      focalPointMobile: '50% 50%',
      colorWash: '#13201d',
      colorWashOpacity: 0.3
    }
  ]
};
