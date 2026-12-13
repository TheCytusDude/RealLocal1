import { Place, Review, Contributor, Zone } from '../types';
import { latLngToSvgCoords, SPECIALTY_PLACE_MACROS } from '../utils/directory';

interface SeedSpotConfig {
  pinNumber: number;
  name: string;
  featuredDish: string;
  address: string;
  zone: Zone;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  googleReviewsText: string;
  googleCategory: string;
  openHours?: string;
  priceRange: string;
  priceLevel: 1 | 2 | 3;
  phone?: string;
  website?: string;
  meals: ('Breakfast' | 'Lunch' | 'Dinner')[];
  cuisines: string[];
  dietary: string[];
  dishes: string[];
  badges: string[];
  imageUrl: string;
  googleMapsUrl: string;
  topQuote: string;
}

const SEED_SPOTS_7_TO_28: SeedSpotConfig[] = [
  {
    pinNumber: 7,
    name: 'Bún Chả Hùng Lẩu',
    featuredDish: 'Bún chả',
    address: '6 Ng. Trạm, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0308,
    lng: 105.8458,
    rating: 4.4,
    reviewCount: 503,
    googleReviewsText: '503 bài viết',
    googleCategory: 'Nhà hàng',
    openHours: '07:00–16:00',
    priceRange: '50.000 – 75.000 ₫',
    priceLevel: 2,
    phone: '+84 345 881 288',
    meals: ['Breakfast', 'Lunch'],
    cuisines: ['Vietnamese', 'Street Food'],
    dietary: [],
    dishes: ['Bún chả'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLew9ibsoa9oxCoAISWJOQNF06Mb3Fj6_QSYxbO0lLpXlWFi-DquhwBdOMlNEJozMzu35IKBHifsHqywEVVBQheUF-QYLaSYZB5cis0L1am94KAkihZ_0jgg9KaRtAKwHX4sH-Io=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/H%C3%B9ng+L%E1%BA%A9u+-+B%C3%BAn+Ch%E1%BA%A3/@21.0308364,105.8457744,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab961ccb975f:0x324cc00a9918999d!8m2!3d21.0308364!4d105.8457744!16s%2Fg%2F11btrr89p5?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.4/5.0 • 503 bài viết): Quán bún chả than hoa lâu năm tại 6 Ngõ Trạm với thịt nướng mềm thơm và nem rán nóng hổi.'
  },
  {
    pinNumber: 8,
    name: 'Miến lươn Chân Cầm',
    featuredDish: 'Miến lươn (fried eel with glass noodles)',
    address: '1 P. Chân Cầm, Hoàn Kiếm, Hà Nội 100000',
    zone: 'Old Quarter',
    lat: 21.0304,
    lng: 105.8487,
    rating: 3.9,
    reviewCount: 644,
    googleReviewsText: '644 bài viết',
    googleCategory: 'Quán mì',
    openHours: '06:00–22:00',
    priceRange: '50.000 – 85.000 ₫',
    priceLevel: 2,
    phone: '+84 375 533 725',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Soups', 'Specialty'],
    dietary: [],
    dishes: ['Miến lươn', 'Chả lươn'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLdnzHmq9RRnfKEXUOEDdgErBQeMD_ejDkzwRZRbIezxwCQSTH6L8RUInIaO0yX19g-qI1tgT4skFkV03VFDo-T66ldLA21AFHEASNc2QF9IxFpRtQ5457IQipj1AVTMNHALsr8-7F1RouA=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Mi%E1%BA%BFn+L%C6%B0%C6%A1n+Ch%C3%A2n+C%E1%BA%A7m/@21.0304395,105.8486898,17z/data=!4m7!3m6!1s0x3135ab95892867b9:0xed5159f29d614f99!8m2!3d21.0304395!4d105.8486898!16s%2Fg%2F11cs31y1t5?hl=vi',
    topQuote:
      'Google Maps (3.9/5.0 • 644 bài viết): Miến lươn trộn, miến lươn xào giòn và nem lươn đặc trưng phố Chân Cầm.'
  },
  {
    pinNumber: 9,
    name: 'Sinh tố Hoa Béo',
    featuredDish: 'Hoa quả dầm & Sinh tố',
    address: '17 P. Tố Tịch, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0324,
    lng: 105.8503,
    rating: 4.3,
    reviewCount: 1658,
    googleReviewsText: '1.658 bài viết',
    googleCategory: 'Nhà hàng tráng miệng',
    openHours: '10:00–00:00',
    priceRange: '30.000 – 75.000 ₫',
    priceLevel: 2,
    phone: '+84 24 3828 8702',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Dessert', 'Street Food', 'Vietnamese'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Hoa quả dầm', 'Tráng miệng'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLfXV1FjxPIPU3dNiIFdQdQChTstgm3za90gSHK_xSTYPjTvezH7USbOst7v3FXWyG2w2HBME8Xd7AAId1NUJVxHW_HR1IcJycEwWeRSHB6YGwPAE97n5pRMv3coimWwKtur1KCxoDjqhTOL=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Sinh+t%E1%BB%91+Hoa+B%C3%A9o/@21.032448,105.8503378,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbfcaa725c7:0xe4ccf3b9881f25bc!8m2!3d21.032448!4d105.8503378!16s%2Fg%2F113gzv_r9?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.3/5.0 • 1.658 bài viết): Phố hoa quả dầm Tố Tịch nổi tiếng với sữa chua nếp cẩm, bingsu xoài và hoa quả dầm kem.'
  },
  {
    pinNumber: 10,
    name: 'Bánh Mỳ Cô Nga',
    featuredDish: 'Bánh mỳ chảo truyền thống',
    address: '2 Tạ Hiện, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Tạ Hiện',
    lat: 21.0355,
    lng: 105.852,
    rating: 4.1,
    reviewCount: 39,
    googleReviewsText: '39 bài viết',
    googleCategory: 'Nhà hàng chuyên phục vụ bữa sáng',
    openHours: '06:30–11:00',
    priceRange: '25.000 – 45.000 ₫',
    priceLevel: 1,
    phone: '+84 24 3926 0124',
    meals: ['Breakfast'],
    cuisines: ['Street Food', 'Vietnamese'],
    dietary: [],
    dishes: ['Bánh mì', 'Bánh mỳ chảo'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLeBi9Oyd9t5Oc9E9l9tOEQYxexAwBa9c3V9_QXtM6vWacdLMuU7HCo-BbWNXqrEWOBjr-92qUSqu1isdmzE8I8nyGQXjr8Gj6M-91IW-ygK7kuL-49AfvMCoa2jxTtykPvjTq98iUTGs-rS=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%A1nh+M%E1%BB%B3+C%C3%B4+Nga/@21.035463,105.8519588,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbf5ae66af5:0x170fe8e49fd01d1c!8m2!3d21.035463!4d105.8519588!16s%2Fg%2F11fy4r9mx0?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.1/5.0 • 39 bài viết): Quán bánh mỳ chảo buổi sáng quen thuộc đầu phố Tạ Hiện với pate, trứng ốp và thịt xá xíu.'
  },
  {
    pinNumber: 11,
    name: 'Cháo lòng Thuốc Bắc',
    featuredDish: 'Cháo lòng',
    address: '88 P.Thuốc Bắc, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội 100000',
    zone: 'Old Quarter',
    lat: 21.0342,
    lng: 105.848,
    rating: 4.0,
    reviewCount: 281,
    googleReviewsText: '281 bài viết',
    googleCategory: 'Quán ăn nhỏ',
    openHours: '06:30–15:00',
    priceRange: '35.000 – 65.000 ₫',
    priceLevel: 1,
    phone: '+84 948 901 954',
    website: 'foody.vn',
    meals: ['Breakfast', 'Lunch'],
    cuisines: ['Street Food', 'Soups', 'Vietnamese'],
    dietary: [],
    dishes: ['Cháo lòng', 'Cháo'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLfHGK1sfjW1zfw4V1pGKb2WxJx_APNruC3y6oyU-OAn6GN4msL8Wxm_PRlfMs-_3XW5ArHDyz09VHQfoC2zwmQw7HQJNWhl6dYCDkAOP-j9I9X_28Qxdk-7F7Ch1MTGtVzbVVMC=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Ch%C3%A1o+L%C3%B2ng+Thu%E1%BB%91c+B%E1%BA%AFc/@21.0341577,105.8479613,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbe8d15f591:0x4d4ab1b6c274ea3e!8m2!3d21.0341577!4d105.8479613!16s%2Fg%2F12mj_ldsx?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.0/5.0 • 281 bài viết): Bát cháo lòng nóng hổi đầy đặn, đậu rán giòn vỏ tại 88 phố Thuốc Bắc.'
  },
  {
    pinNumber: 12,
    name: 'King Roti',
    featuredDish: 'Bánh Roti Cà phê & Socola',
    address: '34 P. Hàng Gai, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội 110703',
    zone: 'Old Quarter',
    lat: 21.0324,
    lng: 105.8506,
    rating: 4.5,
    reviewCount: 2618,
    googleReviewsText: '2.618 bài viết',
    googleCategory: 'Tiệm bánh',
    openHours: '07:00–23:00',
    priceRange: '20.000 – 45.000 ₫',
    priceLevel: 1,
    phone: '+84 906 036 299',
    website: 'kingroti.com',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Bakery', 'Dessert', 'Snacks'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Bánh Roti', 'Tráng miệng'],
    badges: ["Travelers' Choice"],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLeb8HA42a1rNq0zK21ppX1WBaXlEKE9Z2DYXq8mQco47DqqoFxgDJBHYk33-iliGsB-UckTBYg2uQT9soYs5ieruQTPG9QB8hDRayoHVj5YhGGOZhQLrmQuoCjaKzCAxExHOUcY=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/King+Roti+H%C3%A0ng+Gai/@21.0324234,105.8505641,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbfbeaddc01:0xf7a228330bc9032!8m2!3d21.0324234!4d105.8505641!16s%2Fg%2F11bwhz7k8s?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.5/5.0 • 2.618 bài viết): Bánh roti nướng nóng giòn thơm lừng bơ sữa và nhân socola giữa phố Hàng Gai.'
  },
  {
    pinNumber: 13,
    name: 'Nộm nem tai Thắng Béo',
    featuredDish: 'Nộm nem tai',
    address: '10g P. Tôn Thất Thiệp, Ba Đình, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0313,
    lng: 105.8429,
    rating: 4.3,
    reviewCount: 32,
    googleReviewsText: '32 bài viết',
    googleCategory: 'Quán ăn vặt',
    openHours: '14:00–20:00',
    priceRange: '30.000 – 60.000 ₫',
    priceLevel: 1,
    phone: '+84 778 263 559',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Street Food', 'Snacks', 'Vietnamese'],
    dietary: [],
    dishes: ['Nộm nem tai', 'Nem tai', 'Bánh bột lọc'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLePMg-ujb_UukQrLuwtVVhcfR7mNc6ZWRvyotHKohEIqY-q-Mcj732ngBcjA8zWi4KtGZIKgDonQKy6aHE9Zkso-vf4nYb4GiXQAGp0W5ysNDwg6JGpbq9LOzz1xi9q2VhMVsWPGhxMHDs=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/N%E1%BB%99m+nem+tai+Th%E1%BA%AFng+B%C3%A9o/@21.0313442,105.8428618,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abc75bd9942b:0xb6a1f22fc1bd983f!8m2!3d21.0313442!4d105.8428618!16s%2Fg%2F11qb4qcwyx?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.3/5.0 • 32 bài viết): Quán nộm nem tai, bánh bột lọc ăn vặt buổi chiều được dân phố cổ yêu thích tại 10g Tôn Thất Thiệp.'
  },
  {
    pinNumber: 14,
    name: 'Quán Ngan Trăm Món Yến Phương',
    featuredDish: 'Ngan cháy tỏi & Bún miến ngan',
    address: '65 P. Lý Nam Đế, Hoàn Kiếm, Hà Nội',
    zone: 'Cửa Đông',
    lat: 21.0343,
    lng: 105.8449,
    rating: 4.3,
    reviewCount: 467,
    googleReviewsText: '467 bài viết',
    googleCategory: 'Nhà hàng',
    openHours: '07:00–21:30',
    priceRange: '45.000 – 250.000 ₫',
    priceLevel: 2,
    phone: '+84 939 396 668',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Soups', 'Specialty'],
    dietary: [],
    dishes: ['Bún miến ngan', 'Ngan cháy tỏi'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLf6nVYJNLsVC_t8siW_IxKuf_FlV4i6sFczd_hm-d0WncKaKDGUgev_Fkgs9zdwT8hwR4oMTjbFqzF0rZuXGprqpZGcasbJD8dFfjnTApkDOsBUc5HinEs5H322t1ees6aLgGZrlU_vNq0=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Qu%C3%A1n+Ngan+Tr%C4%83m+M%C3%B3n+Y%E1%BA%BFn+Ph%C6%B0%C6%A1ng/@21.033404,105.8470404,17z/data=!4m6!3m5!1s0x3135ab4c15569817:0x82ffac026c2e248a!8m2!3d21.0343153!4d105.8449268!16s%2Fg%2F11g0mhh7sg?entry=ttu',
    topQuote:
      'Google Maps (4.3/5.0 • 467 bài viết): Ngan cháy tỏi mềm thơm, canh măng tiết và miến ngan xào lòng chuẩn vị tại 65 Lý Nam Đế.'
  },
  {
    pinNumber: 16,
    name: 'Bún đậu An An',
    featuredDish: 'Bún đậu',
    address: '7 Ng. Gạch, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Hàng Buồm',
    lat: 21.0364,
    lng: 105.8505,
    rating: 4.5,
    reviewCount: 265,
    googleReviewsText: '265 bài viết',
    googleCategory: 'Quán ăn nhỏ',
    openHours: '09:00–22:00',
    priceRange: '35.000 – 75.000 ₫',
    priceLevel: 1,
    phone: '+84 886 863 679',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Street Food', 'Vietnamese'],
    dietary: [],
    dishes: ['Bún đậu', 'Chả cốm'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLcK1ppmlnBcMgjLd6J-vvIuWfiTR9DCySMKwfnuG5xo0etjJhh3s2kUSNk4J5MBiPXR-T8vgOuKy5Qb6bR1dYETxqQaMQDz8iuzStaCR31lD5cnZhZVSH5cR5InW-Qp3f23DUMHvU0F8910=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%9AN+%C4%90%E1%BA%ACU+AN+AN+(AN+AN%E2%80%99s+Noodle+%26+Tofu+With+Shrimp+Sauce)/@21.0363502,105.8504922,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab000367ff95:0xb993c24366e73ae6!8m2!3d21.0363502!4d105.8504922!16s%2Fg%2F11vm49wlc3?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.5/5.0 • 265 bài viết): Mẹt bún đậu nóng hổi với đậu rán giòn rụm, chả cốm và mắm tôm đậm đà tại Ngõ Gạch.'
  },
  {
    pinNumber: 17,
    name: 'Bún Riêu Cô Hoàn',
    featuredDish: 'Bún riêu',
    address: '47 P. Hàng Lược, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội 100000',
    zone: 'Đồng Xuân',
    lat: 21.0376,
    lng: 105.8481,
    rating: 4.2,
    reviewCount: 188,
    googleReviewsText: '188 bài viết',
    googleCategory: 'Nhà hàng',
    openHours: '06:00–13:30 & 17:00–21:00',
    priceRange: '40.000 – 75.000 ₫',
    priceLevel: 2,
    phone: '+84 339 184 518',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Soups', 'Street Food'],
    dietary: [],
    dishes: ['Bún riêu'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLfoeCQrifrQd7IEY5exUdOg4PMeYyQonAE9LOe-Mg4wsGyW_lPxjDnXqUxgVBsgbgheAL0VAnmZxkp9ySKzM2UeqwxEI-SNBk2m7NU8VswHoBvK9sXT2dI4gvadyCM6cjXjUFNXmfTcU7wI=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%BAn+Ri%C3%AAu+C%C3%B4+Ho%C3%A0n+47+H%C3%A0ng+L%C6%B0%E1%BB%A3c/@21.0376396,105.8481317,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab007d8bceaf:0xe16d58cc120b808b!8m2!3d21.0376396!4d105.8481317!16s%2Fg%2F11z2vnjckb?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.2/5.0 • 188 bài viết): Bún riêu cua giấm bỗng chuẩn vị Hà Nội cổ trên phố Hàng Lược.'
  },
  {
    pinNumber: 18,
    name: 'Xôi chè bà Thìn',
    featuredDish: 'Xôi chè hoa cau & Tào phớ',
    address: '1 P. Bát Đàn, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0337,
    lng: 105.8478,
    rating: 4.2,
    reviewCount: 1919,
    googleReviewsText: '1.919 bài viết',
    googleCategory: 'Cửa hàng bán đồ tráng miệng',
    openHours: '08:15–23:00',
    priceRange: '15.000 – 35.000 ₫',
    priceLevel: 1,
    phone: '+84 936 628 887',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Dessert', 'Street Food', 'Vietnamese'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Xôi chè', 'Tráng miệng'],
    badges: ['Heritage Legend'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLcPWu9u_MVMHCxsRnz9jEkBWJKlH3yEWM0TzyXWwLGKtcQFmqlqaHcBea5On151WyJ11qpgEXYwHVqWrXamolh29vW_Gj1c6ZvjH0Nzbu06ocYxt40zk3pF5OZCGyeS5l8kXRQSmmX6ouAC=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/X%C3%B4i+ch%C3%A8+b%C3%A0+Th%C3%ACn/@21.0337238,105.8478252,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbe8a75ed17:0x32c6c7278d8d8739!8m2!3d21.0337238!4d105.8478252!16s%2Fg%2F11gdvykmq1?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.2/5.0 • 1.919 bài viết): Quán xôi chè gia truyền lâu đời tại ngã tư Bát Đàn – Hàng Bồ.'
  },
  {
    pinNumber: 19,
    name: 'Cháo Sườn Bà Lợi Còng',
    featuredDish: 'Cháo sườn sụn & Quẩy',
    address: '39 Hàng Điếu, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội 100000',
    zone: 'Old Quarter',
    lat: 21.0328,
    lng: 105.847,
    rating: 4.6,
    reviewCount: 375,
    googleReviewsText: '375 bài viết',
    googleCategory: 'Nhà hàng',
    openHours: '06:30–17:30',
    priceRange: '30.000 – 45.000 ₫',
    priceLevel: 1,
    phone: '+84 903 495 419',
    meals: ['Breakfast', 'Lunch'],
    cuisines: ['Street Food', 'Soups', 'Vietnamese'],
    dietary: [],
    dishes: ['Cháo sườn', 'Cháo'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLe7pVLv3G21vfuKLr-FyjLOHqYzNPwXu5Ki5-YQTJrgcstTX8xY2Q3snG9F6ONvW-Pe6pAgpSW9iIaHhIn4T8WGauKra_OOKCUAtd79-jZvScIZi4HeHqbl0Q-kw8nvKtTVlxFO9O5qbDE=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Ch%C3%A1o+S%C6%B0%E1%BB%9Dn+B%C3%A0+L%E1%BB%A3i+C%C3%B2ng/@21.0328258,105.846997,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbd51309c43:0x53cd9e1d24bdc283!8m2!3d21.0328258!4d105.846997!16s%2Fg%2F11fq8slq90?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.6/5.0 • 375 bài viết): Cháo gạo xay mịn nấu sườn sụn nhuyễn cùng ruốc và quẩy giòn tại 39 Hàng Điếu.'
  },
  {
    pinNumber: 20,
    name: 'Bún Chả Que Tre Huyền Anh',
    featuredDish: 'Bún chả que tre',
    address: '33 P. Hàng Giầy, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.035,
    lng: 105.8513,
    rating: 4.5,
    reviewCount: 1148,
    googleReviewsText: '1.148 bài viết',
    googleCategory: 'Nhà hàng châu Á',
    openHours: '08:00–22:00',
    priceRange: '55.000 – 95.000 ₫',
    priceLevel: 2,
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Street Food'],
    dietary: [],
    dishes: ['Bún chả que tre', 'Bún chả'],
    badges: ["Travelers' Choice"],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLfk6sbangPZ_c2VE1YFw5fyzXKtkXOghGMXD1egohEU-ShlWGMvzkLALV58ma4XfexqI0EF6o1JVHRfi_ANJQSJ4JMyWPXlLCWla-igravgwXgt0WwU0kplwWG1Olpvh0sQ8eE-=w640-h400-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%BAn+Ch%E1%BA%A3+Que+Tre+Huy%E1%BB%81n+Anh/@21.0349596,105.8512923,17z/data=!4m6!3m5!1s0x3135ab4331cc7253:0x7363a213d37bbd68!8m2!3d21.0349596!4d105.8512923!16s%2Fg%2F11sys24t8q?entry=tts',
    topQuote:
      'Google Maps (4.5/5.0 • 1.148 bài viết): Bún chả kẹp que tre nướng than thơm lừng giữ ấm trong vại đất trên phố Hàng Giầy.'
  },
  {
    pinNumber: 21,
    name: 'Nhà hàng Red Chilli',
    featuredDish: 'Butter Chicken & Garlic Naan',
    address: '19 P. Hàng Bông, Hàng Gai, Hoàn Kiếm, Hà Nội',
    zone: 'Cửa Nam',
    lat: 21.031,
    lng: 105.8488,
    rating: 4.4,
    reviewCount: 877,
    googleReviewsText: '877 bài viết',
    googleCategory: 'Nhà hàng Ấn Độ',
    openHours: '10:00–23:30',
    priceRange: '150.000 – 350.000 ₫',
    priceLevel: 3,
    phone: '+84 913 461 176',
    website: 'redchillivn.com',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Indian', 'Asian'],
    dietary: ['Vegetarian Friendly', 'Halal', 'Gluten Free Options'],
    dishes: ['Butter Chicken', 'Garlic Naan', 'Biryani'],
    badges: ["Travelers' Choice"],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8WhTbZGIpSpjhog2ONab4EbU5PJqGNqqiFojeskzmNrobqGzLT9koucJ5s8jINGdNOPU2hEE6fw6rdOjT0L0jThggzbAdLt8RXmZVxaLRBCScvWNPjxYE0FTUOkEYLZTmouCk25p=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Nh%C3%A0+h%C3%A0ng+Red+Chilli/@21.0310166,105.8440152,17z/data=!4m7!3m6!1s0x3135ab6b58f5855d:0xc04291f58b79c581!8m2!3d21.0310161!4d105.848778!16s%2Fg%2F11ng0l624c?entry=tts',
    topQuote:
      'Google Maps (4.4/5.0 • 877 bài viết): Nhà hàng Ấn Độ nổi bật trên phố Hàng Bông với Butter Chicken, Garlic Naan nướng lò than và nhiều món Halal/chay.'
  }
];

const SEED_SPOTS_25_TO_31: SeedSpotConfig[] = [
  {
    pinNumber: 25,
    name: 'The Rhythms Restaurant',
    featuredDish: 'Wagyu Steak & Pan-Seared Black Cod',
    address: '7th Floor, 33–35 P. Hàng Dầu, Hoàn Kiếm, Hà Nội',
    zone: 'Lake Area',
    lat: 21.0311,
    lng: 105.854,
    rating: 4.7,
    reviewCount: 270,
    googleReviewsText: '270 bài viết',
    googleCategory: 'Fine dining restaurant',
    openHours: '06:30–22:00',
    priceRange: '650.000 – 1.500.000 ₫',
    priceLevel: 3,
    phone: '+84 24 3939 3228',
    website: 'therhythmsrestaurant.com',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Fine Dining', 'Vietnamese', 'Specialty'],
    dietary: ['Vegetarian Friendly', 'Gluten Free Options'],
    dishes: ['Wagyu Steak', 'Pan-Seared Black Cod', 'Phở cuốn'],
    badges: ["Travelers' Choice", 'Best of the Best'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8WgxjDu_p9Ed5q47wb0JCu8JGohlCgj2kFtC3mGEtuQgHVcEdmPFTKlRBJcybxdpI_drApfER_wm-T-aZQs4qLRtyNii1PMp52je8mlFF6LW3XVOMbVf09r5THAFEsX9j3dpIxumJA=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/The+Rhythms+Restaurant/@21.0311385,105.8492822,17z/data=!4m7!3m6!1s0x3135abd6558f7729:0x3e41bd71e0c511de!8m2!3d21.0311385!4d105.8540458!16s%2Fg%2F11h7v59jl0?entry=tts',
    topQuote:
      'Google Maps (4.7/5.0 • 270 bài viết): Nhà hàng fine dining tầng 7 nhìn trọn Hồ Gươm với bít tết Wagyu và cá tuyết áp chảo.'
  },
  {
    pinNumber: 26,
    name: 'Ốc Nóng Hà Trang',
    featuredDish: 'Ốc mít luộc & Ngao hấp sả dứa',
    address: '1A P. Đinh Liệt, Hàng Đào, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0337,
    lng: 105.8521,
    rating: 4.2,
    reviewCount: 870,
    googleReviewsText: '870 bài viết',
    googleCategory: 'Quán ốc',
    openHours: '15:00–22:00',
    priceRange: '50.000 – 110.000 ₫',
    priceLevel: 2,
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Seafood', 'Street Food', 'Vietnamese'],
    dietary: [],
    dishes: ['Ốc mít luộc', 'Ngao hấp sả dứa', 'Nem chua rán'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLcqCDE4ED9Svyj3Pl-uOSIDpcaqHiFiEijp_4O8KffVsI254-G_T4nNTOhlasXT2MLYzxxCfQY2MdK7PQ8biujp-Q-BMM33wskovXWyP_gQqTrWGESS8PJ80eGt6uJabvXuhNXcyAcELGs=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/%E1%BB%90c+N%C3%B3ng+H%C3%A0+Trang/@21.033749,105.8494711,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab2fa2f1b031:0x5c2412a6316d8cee!8m2!3d21.033749!4d105.8520514!16s%2Fg%2F11j8_jy0m6?entry=tts',
    topQuote:
      'Google Maps (4.2/5.0 • 870 bài viết): Quán ốc luộc lâu năm phố Đinh Liệt nổi danh với nước chấm gừng sả quất cay thơm.'
  },
  {
    pinNumber: 27,
    name: 'Bánh trôi tàu Phạm Bằng',
    featuredDish: 'Bánh trôi tàu gừng & Chí mà phù',
    address: '30 P. Hàng Giầy, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0351,
    lng: 105.8511,
    rating: 4.5,
    reviewCount: 126,
    googleReviewsText: '126 bài viết',
    googleCategory: 'Quán chè',
    openHours: '15:30–22:00',
    priceRange: '30.000 – 45.000 ₫',
    priceLevel: 1,
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Dessert', 'Street Food', 'Vietnamese'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Bánh trôi tàu', 'Chí mà phù', 'Lục tàu xá'],
    badges: ['Heritage Legend'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLd4OYjjg_jcVNFhlu8sZFOgvAA_ZwvizMOuwvb5hEvU1PtMBJ8P1ZNN-xDJK4ahLKbesPaZX2fztaqSNvUFLIdLH6Rb51h2nePtQ3lv33ayWrloM5IfHdt-k2fe0YlDXCCQUfFv8xGgDYkI=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%A1nh+tr%C3%B4i+t%C3%A0u+Ph%E1%BA%A1m+B%E1%BA%B1ng/@21.0350958,105.8485572,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab003daf3ebb:0x80e112099872cc67!8m2!3d21.0350958!4d105.8511375!16s%2Fg%2F11y8n6ps0f?entry=tts',
    topQuote:
      'Google Maps (4.5/5.0 • 126 bài viết): Bánh trôi tàu nóng hổi nước đường gừng ấm và chí mà phù gia truyền tại 30 Hàng Giầy.'
  },
  {
    pinNumber: 28,
    name: 'Cửa Hàng Xôi - Chè Lê Thịnh',
    featuredDish: 'Xôi vò chè hoa cau & Xôi cốm',
    address: '26 P. Gia Ngư, Hàng Bạc, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0332,
    lng: 105.8526,
    rating: 4.2,
    reviewCount: 40,
    googleReviewsText: '40 bài viết',
    googleCategory: 'Quán xôi chè',
    openHours: '06:30–20:30',
    priceRange: '20.000 – 40.000 ₫',
    priceLevel: 1,
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Dessert', 'Street Food', 'Vietnamese'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Xôi vò chè hoa cau', 'Xôi cốm', 'Chè bà cốt'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLfwctO6FjrDB3ewaNjzV7ySDwmE1pFNqmARg2Xdf5_SyXLs9-FvZb8S3hG4SsCDPbMZ3vjZ4_8uGjVIidVGxWd6sND7n8sOIE_TUNVTdCfrsi5s_VStpwpJSHXXyXQkOHYDGr6i72a4Stp4=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/C%E1%BB%ADa+H%C3%A0ng+X%C3%B4i+-+Ch%C3%A8+L%C3%AA+Th%E1%BB%8Bnh/@21.0331559,105.8500262,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abc07f464ac5:0xaa495f68912f7338!8m2!3d21.0331559!4d105.8526065!16s%2Fg%2F12vtlcv4n?entry=tts',
    topQuote:
      'Google Maps (4.2/5.0 • 40 bài viết): Xôi vò chè hoa cau và xôi cốm sen dừa thơm thanh nhẹ tại 26 Gia Ngư.'
  },
  {
    pinNumber: 29,
    name: 'Tiệm Chay Lá - Vegetarian Cuisine',
    featuredDish: 'Cơm chay & Món Việt thuần chay',
    address: '25 P. Hàng Vôi, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.03,
    lng: 105.8567,
    rating: 4.9,
    reviewCount: 144,
    googleReviewsText: '144 bài viết',
    googleCategory: 'Quán ăn nhỏ',
    openHours: '08:30–21:30',
    priceRange: '40.000 – 120.000 ₫',
    priceLevel: 1,
    phone: '+84 825 789 838',
    website: 'facebook.com/quanque8386',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Healthy', 'Specialty'],
    dietary: ['Vegetarian Friendly', 'Vegan Options'],
    dishes: ['Cơm chay', 'Bún chay', 'Món chay'],
    badges: ["Travelers' Choice", 'Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8WhxU2u9JCKdzrROETtU3xJUGUAevtVD7LrgKA7j2LwrA6V6Q_N33tBuifAzCVU-IxljPodblW4bK6vVS1mvhY-1r42UZh3z6qqOS0VVl8OXB0nmvF9Lqa-IvB4joZoAIvaUnhyTEWWe42HS=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Qu%C3%A1n+Qu%C3%AA/@21.029998,105.8566584,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abf266197b81:0xc46049547b7421d5!8m2!3d21.029998!4d105.8566584!16s%2Fg%2F11y84h2vkm',
    topQuote:
      'Google Maps (4.9/5.0 • 144 bài viết): Tiệm chay ấm cúng tại 25 Hàng Vôi chuyên cơm nhà thuần chay Việt Nam thanh đạm, đậm đà vị thảo mộc.'
  },
  {
    pinNumber: 30,
    name: 'Halal Food Station',
    featuredDish: 'Phở Bò Halal & Cơm Gà Halal',
    address: '23 Hàng Cót, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Phùng Hưng',
    lat: 21.0382,
    lng: 105.8472,
    rating: 4.8,
    reviewCount: 513,
    googleReviewsText: '513 bài viết',
    googleCategory: 'Halal restaurant',
    openHours: '10:00–23:00',
    priceRange: '50.000 – 120.000 ₫',
    priceLevel: 2,
    phone: '+84 764 106 691',
    website: 'hfs.kachico.vn',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Healthy', 'Asian'],
    dietary: ['Halal'],
    dishes: ['Phở bò Halal', 'Bún chả Halal', 'Cơm gà Halal'],
    badges: ["Travelers' Choice", 'Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLdDMiGYUJ6p1Mrt1mCdXg-HgzwTvCLuFRq5t2ipxvjvt80OyXCzd-jg9E4VZsFUEvMy51J_INYEGSRzFhZ1Z-p4Pi4FGK5QQSXRHoURoHcOdP9sR1KA_adDsS3Zn_IuOJJn7PqKhg=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Halal+Food+Station/@21.0382138,105.8472076,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab5ff8add371:0xa8b323877b68078b!8m2!3d21.0382138!4d105.8472076!16s%2Fg%2F11wj6xdmzm',
    topQuote:
      'Google Maps (4.8/5.0 • 513 bài viết): Quán ăn Việt chuẩn Halal giữa lòng Phố Cổ tại 23 Hàng Cót với phở bò Halal, bún chả gà và bánh mì nóng giòn.'
  },
  {
    pinNumber: 31,
    name: 'Kachi Kitchen',
    featuredDish: 'Chicken Biryani, Masala & Món Halal',
    address: '58-2 Ng. Hàng Đậu, Ba Đình, Hà Nội',
    zone: 'Đồng Xuân',
    lat: 21.0405,
    lng: 105.8481,
    rating: 4.8,
    reviewCount: 1580,
    googleReviewsText: '1.580 bài viết',
    googleCategory: 'Halal restaurant',
    openHours: '11:00–23:00',
    priceRange: '120.000 – 350.000 ₫',
    priceLevel: 2,
    phone: '+84 769 111 786',
    website: 'hanoi.kachico.vn',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Indian', 'Asian', 'Vietnamese'],
    dietary: ['Halal', 'Vegetarian Friendly'],
    dishes: ['Biryani', 'Butter Chicken', 'Garlic Naan'],
    badges: ["Travelers' Choice", 'Best of the Best'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLcxcnHpqp0qK8KeRO2oUTFkt5K4GQveYseEZXoXjbLouNbI3Norol1FFJ6VR1ggqUG121Izk0yfq0Cz1Lm2Gc_tpmzI2SsYWHWNxpc6DsOhSmuL6lNdYHYevJGW2Q5PeqJC3jTG=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/The+Multi-Cuisnes+Halal+Restaurant/@21.0404578,105.8480552,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abfac8b8486d:0x3a8e32202d481fe6!8m2!3d21.0404578!4d105.8480552!16s%2Fg%2F11v6jtpl15',
    topQuote:
      'Google Maps (4.8/5.0 • 1.580 bài viết): Nhà hàng đa ẩm thực Halal gần Chợ Đồng Xuân nổi bật với Chicken Biryani, Butter Chicken và thực đơn chay phong phú.'
  }
];

const SEED_SPOTS_32_TO_35: SeedSpotConfig[] = [
  {
    pinNumber: 32,
    name: 'BÒ NẦM NƯỚNG TÙNG QUẨY',
    featuredDish: 'Bò nầm nướng giấy bạc',
    address: '6B P. Cửa Đông, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội 000084',
    zone: 'Cửa Đông',
    lat: 21.0347,
    lng: 105.8469,
    rating: 4.9,
    reviewCount: 181,
    googleReviewsText: '181 bài viết',
    googleCategory: 'Nhà hàng món nướng',
    openHours: '10:00–15:00 & 17:00–22:30',
    priceRange: '100.000 – 300.000 ₫',
    priceLevel: 2,
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Street Food', 'Specialty'],
    dietary: [],
    dishes: ['Bò nầm nướng', 'Nầm nướng giấy bạc', 'Bò nướng'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLe4X01b-ASeSvmqoHBWsGe-oNuV6U3Jrtlv34_M6dYner3MOMguvYgO5bWuz2CxV_cXAeQrABrreVE70wxtU-jMc7o9dEc_BN-vRHTlv6ll0xUPphE8iNtiq6JJzBR-YaTVhRiNfk7-UlJ9=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%92+N%E1%BA%A6M+N%C6%AF%E1%BB%9ANG+T%C3%99NG+QU%E1%BA%A8Y/@21.0346626,105.8468644,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab003abcb22b:0xf029781442b833e8!8m2!3d21.0346626!4d105.8468644!16s%2Fg%2F11z3zwsls8?entry=tts&hl=vi',
    topQuote:
      'Bò nầm nướng giấy bạc thơm ngon, tẩm ướp đậm đà, ăn rất cuốn. Không gian phố cổ rộng rãi, nhạc vui nhộn, tạo không khí sôi động, phù hợp tụ tập bạn bè.'
  },
  {
    pinNumber: 33,
    name: 'RuNam Phố Nhà Thờ',
    featuredDish: 'Cà phê trứng lá dừa & Món Việt truyền thống',
    address: '13 P. Nhà Thờ, Hoàn Kiếm, Hà Nội',
    zone: 'Nhà Thờ',
    lat: 21.0289,
    lng: 105.8499,
    rating: 4.3,
    reviewCount: 669,
    googleReviewsText: '669 bài viết',
    googleCategory: 'Nhà hàng',
    openHours: '07:00–23:00',
    priceRange: '400.000 – 500.000 ₫',
    priceLevel: 3,
    phone: '+84 24 3928 6697',
    website: 'caferunam.com',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Cafe', 'Vietnamese', 'Specialty'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Cà phê trứng lá dừa', 'Bánh canh cua', 'Kem bơ dừa'],
    badges: ['Heritage View', "Travelers' Choice"],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8Whh4zygltwlh_02sfhHH1Tnm8v_Uj9yQFx8XFzpLjHOXIIevGGFmXjqCWcDoXZfmkO434dgclOpqiZMg3dAhI0plwRzgEZXxbw3WKEyJ59e0hGbDBU-sMe3DRAZ1FCx5-9eEB1h6Jcejww=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/RuNam+Ph%E1%BB%91+Nh%C3%A0+Th%E1%BB%9D/@21.0289113,105.8499351,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab2c733cb593:0x3b367dc6211e9ef3!8m2!3d21.0289113!4d105.8499351!16s%2Fg%2F11t29n2hwz?entry=tts&hl=vi',
    topQuote:
      'Nhà hàng nằm ở phố Nhà Thờ, ngay gần Nhà Thờ Lớn. Hai món cafe trứng và cafe trứng lá dừa rất độc đáo, cùng nhiều món ăn truyền thống Việt Nam.'
  },
  {
    pinNumber: 34,
    name: 'Ngan ngon Trâm',
    featuredDish: 'Ngan cháy tỏi & Bún măng ngan',
    address: '42 P. Hàng Nón, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    lat: 21.0326,
    lng: 105.8476,
    rating: 4.4,
    reviewCount: 491,
    googleReviewsText: '491 bài viết',
    googleCategory: 'Nhà hàng Việt Nam',
    openHours: '10:00–23:30',
    priceRange: '100.000 – 300.000 ₫',
    priceLevel: 2,
    phone: '+84 912 784 242',
    website: 'facebook.com/nganngontram',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Street Food', 'Soups'],
    dietary: [],
    dishes: ['Ngan cháy tỏi', 'Ngan luộc', 'Canh măng tiết'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLflckOu63x37Vq-qjX7UFKU-9mP0Bv7H60Dg0OGagJj7MzJESsFjUXR1KqtZlRb2oDdC2NgSW9nvL9qXfCjnVYFNOgW4sD9TePZvYirSe0uGAaU5uMa8x7Z7AUYK1TqQt7i1s4po3yjNeSD=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/Ngan+ngon+Tr%C3%A2m/@21.0325512,105.8476174,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abff1e226ac9:0xc09a35f169d29fec!8m2!3d21.0325512!4d105.8476174!16s%2Fg%2F11j1zpbhc_?entry=tts&hl=vi',
    topQuote:
      'Ngan siêu ngon, không bị hôi. Gọi combo 300k cho 2 người ăn no căng, ngan luộc ngọt thịt, ngan cháy tỏi nêm nếm gia vị vừa vặn, nước chấm đỉnh.'
  },
  {
    pinNumber: 35,
    name: 'Bún riêu tôm Cô Hương Béo',
    featuredDish: 'Bún riêu tôm',
    address: '15D Hàng Cót, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Phùng Hưng',
    lat: 21.0384,
    lng: 105.8472,
    rating: 3.8,
    reviewCount: 137,
    googleReviewsText: '137 bài viết',
    googleCategory: 'Nhà hàng Việt Nam',
    priceRange: '65.000 – 120.000 ₫',
    priceLevel: 2,
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Street Food', 'Soups'],
    dietary: [],
    dishes: ['Bún riêu tôm', 'Chả tôm', 'Nem'],
    badges: ['Local Favorite'],
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8Whw4Ru_5PYdXTxZ1iafzj4HrGLxU-06m5zZRn6_aiySNrALQrsnXgRmUQ7ZNgcandeG3okk5KWxNxpEiEfYHPlphLlGTAiHLlPARKPj-o4l0DkVFE2xm2eUxufaO3pRH-l1fRkT=w800-h500-k-no',
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%BAn+ri%C3%AAu+t%C3%B4m+C%C3%B4+H%C6%B0%C6%A1ng+B%C3%A9o/@21.0384363,105.8472061,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab0003e46697:0x65341783d6e383f!8m2!3d21.0384363!4d105.8472061!16s%2Fg%2F11yltrjv4h?entry=tts&hl=vi',
    topQuote:
      'Quán sạch sẽ, đồ ăn ngon và khá đầy đặn. Một bát bún nước dùng đậm đà, topping nhiều, thịt mềm, chả và đậu đều ngon.'
  }
];

function buildSeedPlace(cfg: SeedSpotConfig): Place {
  const id = `place-${cfg.pinNumber}`;
  const macro = SPECIALTY_PLACE_MACROS[id];
  return {
    id,
    pinNumber: cfg.pinNumber,
    name: cfg.name,
    featuredDish: cfg.featuredDish,
    vietnameseDish: cfg.featuredDish,
    address: cfg.address,
    zone: cfg.zone,
    avgRating: cfg.rating,
    rating: cfg.rating,
    reviewCount: cfg.reviewCount,
    reviewsCount: cfg.reviewCount,
    googleReviewsText: cfg.googleReviewsText,
    googleCategory: cfg.googleCategory,
    openHours: cfg.openHours,
    priceRange: cfg.priceRange,
    priceLevel: cfg.priceLevel,
    phone: cfg.phone,
    website: cfg.website,
    meals: cfg.meals,
    cuisines: cfg.cuisines,
    dietary: cfg.dietary,
    dishes: cfg.dishes,
    badges: cfg.badges,
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: cfg.meals,
      cuisines: cfg.cuisines,
      dietary: cfg.dietary,
      dishes: cfg.dishes,
      badges: cfg.badges
    },
    coordinates: latLngToSvgCoords(cfg.lat, cfg.lng),
    geoCoordinates: { lat: cfg.lat, lng: cfg.lng },
    googleMapsUrl: cfg.googleMapsUrl,
    topQuote: cfg.topQuote,
    imageUrl: cfg.imageUrl,
    imagePrompt: `${cfg.name} - ${cfg.featuredDish}`,
    isPlaceholder: false,
    simpleMacros: macro
      ? {
          dishName: macro.dishName,
          calories: macro.calories,
          protein: macro.protein,
          carbs: macro.carbs,
          fat: macro.fat
        }
      : undefined
  };
}

export const INITIAL_PLACES: Place[] = [
  {
    id: 'place-1',
    pinNumber: 1,
    name: 'Café Giảng',
    featuredDish: 'Cà phê trứng (Egg coffee • VDD SFF-113060)',
    vietnameseDish: 'Cà phê trứng (Egg coffee • VDD SFF-113060)',
    address: '39 P. Nguyễn Hữu Huân, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Tràng Tiền',
    avgRating: 4.4,
    rating: 4.4,
    reviewCount: 17841,
    reviewsCount: 17841,
    googleReviewsText: '17.841 bài viết',
    googleCategory: 'Quán cà phê',
    phone: '+84 917 002 299',
    website: 'cafegiang.vn',
    meals: ['Breakfast', 'Lunch'],
    cuisines: ['Cafe', 'Vietnamese', 'Heritage Beverage'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Cà phê trứng', 'Egg coffee'],
    badges: ["Travelers' Choice", 'Best of the Best', 'Heritage 1946'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Breakfast', 'Lunch'],
      cuisines: ['Cafe', 'Vietnamese', 'Heritage Beverage'],
      dietary: ['Vegetarian Friendly'],
      dishes: ['Cà phê trứng', 'Egg coffee'],
      badges: ["Travelers' Choice", 'Best of the Best', 'Heritage 1946']
    },
    coordinates: latLngToSvgCoords(21.0335, 105.8545),
    geoCoordinates: { lat: 21.0335, lng: 105.8545 },
    googleMapsUrl:
      'https://www.google.com/maps/place/Caf%C3%A9+Gi%E1%BA%A3ng/@21.0334664,105.854518,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abc0ee85335d:0xfca3408ac50e7363!8m2!3d21.0334664!4d105.854518!16s%2Fg%2F11bxg4n3g3?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.4/5.0 • 17.841 bài viết) & Viện Dinh Dưỡng VDD SFF-113060 (228.8 Kcal): Cà phê trứng chuẩn vị Hà Nội từ 1946 với 55g lòng đỏ trứng gà đánh bông (179.6 Kcal), 15g sữa đặc (49.1 Kcal) và 10g cà phê đen đậm đà.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8Wg9YCfGMPmlzVxU03_PCr-E6DlIiwQ5nU4UKc4K3qknUkkJQpuizmmqyoQAuNj8U2CBujfTUeKCA0P9MCdH19EFLxvE723vYVohZge_qWAq3cFlEng_zLdr4pNcCAurBO_kI1d9pJi2YhY=w800-h500-k-no',
    imagePrompt:
      'Traditional Hanoi egg coffee in a small glass cup nestled inside a warm water bowl, golden foam on top with vintage ceramic floor and wooden stool ambiance.',
    openHours: '07:00–22:30',
    priceRange: '40.000 – 45.000 ₫',
    priceLevel: 1
  },
  {
    id: 'place-2',
    pinNumber: 2,
    name: 'Phở Gia Truyền Bát Đàn',
    featuredDish: 'Phở bò tái (Noodle soup with eye round steak & meat balls • VDD HAN-113047)',
    vietnameseDish: 'Phở bò tái (Noodle soup with eye round steak & meat balls • VDD HAN-113047)',
    address: '49 P. Bát Đàn, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    avgRating: 4.3,
    rating: 4.3,
    reviewCount: 5806,
    reviewsCount: 5806,
    googleReviewsText: '5.806 bài viết',
    googleCategory: 'Nhà hàng phở',
    meals: ['Breakfast', 'Dinner'],
    cuisines: ['Vietnamese', 'Soups', 'Street Food'],
    dietary: [],
    dishes: ['Phở', 'Phở bò tái'],
    badges: ["Travelers' Choice", 'Michelin Bib Gourmand'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Breakfast', 'Dinner'],
      cuisines: ['Vietnamese', 'Soups', 'Street Food'],
      dietary: [],
      dishes: ['Phở', 'Phở bò tái'],
      badges: ["Travelers' Choice", 'Michelin Bib Gourmand']
    },
    coordinates: { x: 250, y: 160 },
    geoCoordinates: { lat: 21.0336, lng: 105.8465 },
    googleMapsUrl:
      'https://www.google.com/maps/place/Ph%E1%BB%9F+Gia+Truy%E1%BB%81n+B%C3%A1t+%C4%90%C3%A0n/@21.0336237,105.8465147,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbdd58dba3b:0x5e1e2c89bfc598b!8m2!3d21.0336237!4d105.8465147!16s%2Fg%2F11cnw9zr32?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.3/5.0 • 5.806 bài viết) & Viện Dinh Dưỡng VDD HAN-113047 (441.7 Kcal): Nước dùng hầm xương trong vắt cùng 162g bánh phở (228.7 Kcal), 64g thịt bò loại I (75.6 Kcal), 42g bánh quẩy (123.8 Kcal) và hành lá.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8WgFwCVlsbL05cem4Co-wD874yAH5GyuicOmU_LAAhrDG01ghKi0uAC5Q5bYHcVqe3hxY1XpdufmPD1s8pnXJv_m-DbwfpxgyaR3AFIsj1GKxde03dr6ETau-yyaFLy73F2cDIpqJmjZWjpS=w800-h500-k-no',
    imagePrompt:
      'Steaming bowl of northern Hanoi beef pho with scallions, clear amber broth, tender rare flank slices, set on a low sidewalk table in Hanoi Old Quarter.',
    openHours: '06:00–11:00 & 17:00–21:30',
    priceRange: '50.000 – 75.000 ₫',
    priceLevel: 2
  },
  {
    id: 'place-3',
    pinNumber: 3,
    name: 'Vua Chả Cá - 09 Lý Thường Kiệt',
    featuredDish: 'Chả cá lã vọng (Rice vermicelli with fried fish-paste • VDD SFF-111017)',
    vietnameseDish: 'Chả cá lã vọng (Rice vermicelli with fried fish-paste • VDD SFF-111017)',
    address: '9 Lý Thường Kiệt, Phan Chu Trinh (Cửa Nam), Hoàn Kiếm, Hà Nội',
    zone: 'Lý Thường Kiệt',
    avgRating: 4.8,
    rating: 4.8,
    reviewCount: 6698,
    reviewsCount: 6698,
    googleReviewsText: '6.698 bài viết',
    googleCategory: 'Nhà hàng Việt Nam',
    phone: '+84 968 196 625',
    website: 'facebook.com/vuachaca',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Street Food', 'Specialty'],
    dietary: ['Gluten Free Options'],
    dishes: ['Chả cá', 'Chả cá lã vọng'],
    badges: ["Travelers' Choice", 'Best of the Best', 'Specialty Dining'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Lunch', 'Dinner'],
      cuisines: ['Vietnamese', 'Street Food', 'Specialty'],
      dietary: ['Gluten Free Options'],
      dishes: ['Chả cá', 'Chả cá lã vọng'],
      badges: ["Travelers' Choice", 'Best of the Best', 'Specialty Dining']
    },
    coordinates: { x: 465, y: 420 },
    geoCoordinates: { lat: 21.0212, lng: 105.857 },
    googleMapsUrl:
      'https://www.google.com/maps/place/Vua+Ch%E1%BA%A3+C%C3%A1/@21.0211502,105.8569722,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab59c1a0c6c5:0xdfacac4d3c20b9fb!8m2!3d21.0211502!4d105.8569722!16s%2Fg%2F11h1qy9403?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.8/5.0 • 6.698 bài viết) & Viện Dinh Dưỡng VDD SFF-111017 (666.1 Kcal): 144g cá lăng rán đảo nóng tại bàn cùng 22g thì là, 49g hành hoa, 33g lạc rang, 227g bún tươi và 59g mắm tôm chanh đường.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLdhI3iaGuVCObP8zFXX6L_VL4X9xvwCzJkGovo-psPL3-4hVzYF_TWjdcCLhvlsXho5scJw881NSTidtBAttcK69NXWy0060m6ndzdpkcUwGDgKjMAYBmQulSLL2yFXMl4WVH_YVg=w800-h500-k-no',
    imagePrompt:
      'Vua Chả Cá - 09 Lý Thường Kiệt warm brick storefront and traditional Hanoi grilled fish dining hall in Hoàn Kiếm.',
    openHours: '10:00–14:30 & 17:00–22:00',
    priceRange: '150.000 – 250.000 ₫',
    priceLevel: 3
  },
  {
    id: 'place-4',
    pinNumber: 4,
    name: 'Bún Chả Đắc Kim',
    featuredDish: 'Bún chả (HAN-113016) & Bún nem cua bể (SFF-113017)',
    vietnameseDish: 'Bún chả (HAN-113016) & Bún nem cua bể (SFF-113017)',
    address: '1 P. Hàng Mành, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    avgRating: 3.9,
    rating: 3.9,
    reviewCount: 8770,
    reviewsCount: 8770,
    googleReviewsText: '8.770 bài viết',
    googleCategory: 'Nhà hàng Việt Nam',
    phone: '+84 24 3828 7060',
    website: 'bunchahangmanh.vn',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Vietnamese', 'Street Food'],
    dietary: [],
    dishes: ['Bún chả', 'Bún nem cua bể', 'Nem cua bể'],
    badges: ["Travelers' Choice"],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Lunch', 'Dinner'],
      cuisines: ['Vietnamese', 'Street Food'],
      dietary: [],
      dishes: ['Bún chả', 'Bún nem cua bể', 'Nem cua bể'],
      badges: ["Travelers' Choice"]
    },
    coordinates: { x: 300, y: 240 },
    geoCoordinates: { lat: 21.0322, lng: 105.8482 },
    googleMapsUrl:
      'https://www.google.com/maps/place/B%C3%BAn+Ch%E1%BA%A3+%C4%90%E1%BA%AFc+Kim/@21.0322493,105.8482095,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abbe40899a17:0x9aa20a2ad5a0f0e4!8m2!3d21.0322493!4d105.8482095!16s%2Fg%2F1thpz5ms?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (3.9/5.0 • 8.770 bài viết) & Viện Dinh Dưỡng: Bún chả than hoa HAN-113016 (1.230,6 Kcal • 163g chả nướng, 397g bún) và Bún nem cua bể SFF-113017 (596,3 Kcal • 90g nem cua bể giòn rụm, 300g bún).',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLdsQR6fd7IasdWOmGu_crGxwHG53gvM03qP8VweSAJ1VH0GV01DPZlSybyqZO2_gqADXD8GZWVikQ5Vn3tl3WY0ABFJ8KvWxvQHxjBVXNMWCd1eULMXRtr5kt9XQnEQm3tHn3vGbBlp5QqF=w800-h500-k-no',
    imagePrompt:
      'A generous Hanoi Bun Cha spread with grilled pork patties in amber nuoc cham broth, fresh aromatic mint and perilla herbs, vermicelli, and sliced papaya.',
    openHours: '09:00–21:00',
    priceRange: '70.000 – 140.000 ₫',
    priceLevel: 2
  },
  {
    id: 'place-5',
    pinNumber: 5,
    name: 'Bánh mì 25',
    featuredDish: 'Bánh mì thập cẩm (Mixed Vietnamese baguette • VDD HAN-112048)',
    vietnameseDish: 'Bánh mì thập cẩm (Mixed Vietnamese baguette • VDD HAN-112048)',
    address: '25 P. Hàng Cá, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    avgRating: 4.5,
    rating: 4.5,
    reviewCount: 18315,
    reviewsCount: 18315,
    googleReviewsText: '18.315 bài viết',
    googleCategory: 'Cửa hàng sandwich',
    phone: '+84 942 548 214',
    website: 'banhmi25.net',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Street Food', 'Healthy', 'Vietnamese'],
    dietary: ['Vegetarian Friendly', 'Vegan Options'],
    dishes: ['Bánh mì', 'Bánh mì thập cẩm'],
    badges: ["Travelers' Choice"],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Breakfast', 'Lunch', 'Dinner'],
      cuisines: ['Street Food', 'Healthy', 'Vietnamese'],
      dietary: ['Vegetarian Friendly', 'Vegan Options'],
      dishes: ['Bánh mì', 'Bánh mì thập cẩm'],
      badges: ["Travelers' Choice"]
    },
    coordinates: { x: 330, y: 80 },
    geoCoordinates: { lat: 21.0361, lng: 105.8486 },
    googleMapsUrl:
      'https://www.google.com/maps/place/Banh+Mi+25/@21.036113,105.848577,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab74bb3716b5:0xebfbc0d84354deb3!8m2!3d21.036113!4d105.848577!16s%2Fg%2F11tw_4rt41?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.5/5.0 • 18.315 bài viết) & Viện Dinh Dưỡng VDD HAN-112048 (678.8 Kcal): 71g bánh mì nướng giòn (177.5 Kcal), 65g pate gan (212 Kcal), 38g thịt nguội (120.9 Kcal), 30g thịt ba chỉ rán (98.5 Kcal), ruốc và dưa chuột.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLfe4bRT4aiR0HT2PjDaOEDmQR8x1-WexZR7FCTM34QkHsy7ufFZscREQxPCwjBGEZpy5Y3cNePZs5_DpSzmPPHaAajJDzwwt479Q9vDE6XVTTqwPZWQ5knTUgsR-GXr3q21vBpa=w800-h500-k-no',
    imagePrompt:
      'Freshly toasted Vietnamese banh mi sandwich overflowing with seasoned pork, pickled carrots, cilantro sprigs, and pate on rustic kraft paper wrapper.',
    openHours: '07:00–21:00',
    priceRange: '35.000 – 75.000 ₫',
    priceLevel: 2
  },
  {
    id: 'place-6',
    pinNumber: 6,
    name: 'Long Vi Dung Nộm Thịt Bò Khô',
    featuredDish: 'Nộm bò khô (Dried beef salad • VDD HAN-112061)',
    vietnameseDish: 'Nộm bò khô (Dried beef salad • VDD HAN-112061)',
    address: 'P. Hồ Hoàn Kiếm / 23 P. Hàng Bạc, Hoàn Kiếm, Hà Nội',
    zone: 'Lake Area',
    avgRating: 4.0,
    rating: 4.0,
    reviewCount: 1720,
    reviewsCount: 1720,
    googleReviewsText: '1.720 bài viết',
    googleCategory: 'Nhà hàng',
    phone: '+84 904 656 708',
    website: 'foody.vn',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Street Food', 'Healthy', 'Snacks'],
    dietary: ['Gluten Free Options'],
    dishes: ['Nộm', 'Nộm bò khô', 'Bánh bột lọc'],
    badges: ['Lake Legend'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Lunch', 'Dinner'],
      cuisines: ['Street Food', 'Healthy', 'Snacks'],
      dietary: ['Gluten Free Options'],
      dishes: ['Nộm', 'Nộm bò khô', 'Bánh bột lọc'],
      badges: ['Lake Legend']
    },
    coordinates: { x: 410, y: 260 },
    geoCoordinates: { lat: 21.032, lng: 105.853 },
    googleMapsUrl:
      'https://www.google.com/maps/place/Long+Vi+Dung+N%E1%BB%99m+Th%E1%BB%8Bt+B%C3%B2+Kh%C3%B4/@21.032042,105.8530204,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abc0728e68db:0x8243816075c118ac!8m2!3d21.032042!4d105.8530204!16s%2Fg%2F11bz__dqxv?hl=vi&entry=ttu',
    topQuote:
      'Google Maps (4.0/5.0 • 1.720 bài viết) & Viện Dinh Dưỡng VDD HAN-112061 (397.6 Kcal): 15 thành phần gồm 66g đu đủ, 180g nước trộn, 16g lạc rang, mề gà chiên, sụn rán, lách bò chiên, thịt bò hầm/luộc/khô và rau kinh giới.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AL4_8Wg9jwTR1bJkuX0dRcxMVL2wsg1XmG0rKshdZhj2ge88IsJ6VjeMV90DJ8JFTJHwFALUm-ubGWTJ1q4xHta73kgYHpCjKK9SjVoIE5aes59dO8sG-oHCUIaj2SBUYs7HREwGN1K2xAb6iNg3=w800-h500-k-no',
    imagePrompt:
      'Vibrant Vietnamese green papaya salad plate with dark cured dried beef jerky, roasted crushed peanuts, fresh Vietnamese herbs on small outdoor stools.',
    openHours: '08:30–23:30',
    priceRange: '35.000 – 65.000 ₫',
    priceLevel: 1
  },
  ...SEED_SPOTS_7_TO_28.map(buildSeedPlace),
  {
    id: 'place-22',
    pinNumber: 22,
    name: 'Cửa hàng bánh gối Lý Quốc Sư',
    featuredDish: 'Bánh gối & Bánh rán mặn (Crispy pillow dumplings)',
    vietnameseDish: 'Bánh gối & Bánh rán mặn (Crispy pillow dumplings)',
    address: '52 P. Lý Quốc Sư, Hoàn Kiếm, Hà Nội',
    zone: 'Nhà Thờ',
    avgRating: 4.3,
    rating: 4.3,
    reviewCount: 876,
    reviewsCount: 876,
    googleReviewsText: '876 bài viết',
    googleCategory: 'Nhà hàng Việt Nam',
    phone: '+84 946 656 056',
    website: 'foody.vn',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Street Food', 'Vietnamese', 'Snacks'],
    dietary: [],
    dishes: ['Bánh gối', 'Bánh rán mặn', 'Nem cua bể'],
    badges: ['Local Favorite'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Lunch', 'Dinner'],
      cuisines: ['Street Food', 'Vietnamese', 'Snacks'],
      dietary: [],
      dishes: ['Bánh gối', 'Bánh rán mặn', 'Nem cua bể'],
      badges: ['Local Favorite']
    },
    coordinates: latLngToSvgCoords(21.0293, 105.8492),
    geoCoordinates: { lat: 21.0293, lng: 105.8492 },
    googleMapsUrl:
      'https://www.google.com/maps/place/C%E1%BB%ADa+h%C3%A0ng+b%C3%A1nh+g%E1%BB%91i+L%C3%BD+Qu%E1%BB%91c+S%C6%B0/@21.0293406,105.8492227,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab959f39165f:0xf23b896a3af9a538!8m2!3d21.0293406!4d105.8492227!16s%2Fg%2F11gdkkb29w?entry=tts&hl=vi',
    topQuote:
      'Google Maps (4.3/5.0 • 876 bài viết): Quán bánh gối nổi tiếng phố Lý Quốc Sư gần Nhà Thờ Lớn với vỏ giòn rụm, nhân đầy đặn, bánh rán mặn và nước chấm chua ngọt hài hòa.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLc2y5lrSLdom9iB-z7gfalVAJ39qSD213cVSoAmWaaezAsaEyaZodizpFBjLoj8PbUpfyf-yRjMU_OqgwG0LxKCU3Zvyr1pEqrgze2khKSpk6oXOzL_xTD3sdqI3_w2bPmDmMx32N0buWI=w640-h400-k-no',
    imagePrompt:
      'Crispy golden Vietnamese bánh gối pillow dumplings and bánh rán mặn served with fresh herbs and sweet-sour dipping fish sauce at 52 Lý Quốc Sư.',
    openHours: '08:00–21:30',
    priceRange: '15.000 – 70.000 ₫',
    priceLevel: 1,
    simpleMacros: {
      dishName: 'Bánh gối Lý Quốc Sư (2 chiếc)',
      calories: 465,
      protein: 14.5,
      carbs: 48.2,
      fat: 23.8
    }
  },
  {
    id: 'place-23',
    pinNumber: 23,
    name: 'Every Half Coffee Roasters - Bưu Điện Hà Nội',
    featuredDish: 'Specialty Pour-Over & Cà phê sữa',
    vietnameseDish: 'Specialty Pour-Over & Cà phê sữa',
    address: '10 P. Lê Thạch, French Quarter, Hoàn Kiếm, Hà Nội',
    zone: 'French Quarter',
    avgRating: 4.8,
    rating: 4.8,
    reviewCount: 204,
    reviewsCount: 204,
    googleReviewsText: '204 bài viết',
    googleCategory: 'Quán cà phê',
    phone: '+84 838 999 125',
    website: 'everyhalf.vn',
    meals: ['Breakfast', 'Lunch'],
    cuisines: ['Cafe', 'Vietnamese', 'Specialty'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Cà phê sữa', 'Pour-over coffee', 'Matcha'],
    badges: ["Travelers' Choice", 'Best of the Best'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Breakfast', 'Lunch'],
      cuisines: ['Cafe', 'Vietnamese', 'Specialty'],
      dietary: ['Vegetarian Friendly'],
      dishes: ['Cà phê sữa', 'Pour-over coffee', 'Matcha'],
      badges: ["Travelers' Choice", 'Best of the Best']
    },
    coordinates: latLngToSvgCoords(21.0271, 105.8541),
    geoCoordinates: { lat: 21.0271, lng: 105.8541 },
    googleMapsUrl:
      'https://www.google.com/maps/place/Every+Half+Coffee+Roasters+-+B%C6%B0u+%C4%90i%E1%BB%87n+H%C3%A0+N%E1%BB%99i/@21.0271251,105.849298,17z/data=!4m7!3m6!1s0x3135ab401f72e97d:0xc73709678b0d826!8m2!3d21.0271251!4d105.8540616!16s%2Fg%2F11zggkqytz?entry=tts&hl=vi',
    topQuote:
      'Google Maps (4.8/5.0 • 204 bài viết): Quán cà phê rang xay specialty ngay cạnh Bưu Điện Hà Nội và vườn hoa Bờ Hồ, nổi bật với cà phê sữa, pour-over và không gian xanh sáng sủa.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLdOJkGHd1hwBAeZyMUgiB8IRsJrCBjNF9EFpUnKlD0nmaDUe6T_LwxSYHDyZdJ6RRRmX-QHAVNvoUZE_jx13_Bp5wCU6TAEOJqO--jKGuqwFcisqvktuRiYzmCHosGh9qbFF6IOi2NNyYcb=w640-h400-k-no',
    imagePrompt:
      'Every Half Coffee Roasters specialty coffee bar at 10 Lê Thạch near Hanoi Post Office and Hoàn Kiếm Lake.',
    openHours: '07:00–21:30',
    priceRange: '50.000 – 95.000 ₫',
    priceLevel: 2,
    simpleMacros: {
      dishName: 'Cà phê sữa & Pour-Over (1 ly)',
      calories: 145,
      protein: 3.2,
      carbs: 18.5,
      fat: 6.4
    }
  },
  {
    id: 'place-24',
    pinNumber: 24,
    name: 'Cafe Phố Cổ',
    featuredDish: 'Cà phê trứng & Cacao trứng',
    vietnameseDish: 'Cà phê trứng & Cacao trứng',
    address: '11 P. Hàng Gai, Hoàn Kiếm, Hà Nội 10000',
    zone: 'Old Quarter',
    avgRating: 4.3,
    rating: 4.3,
    reviewCount: 3251,
    reviewsCount: 3251,
    googleReviewsText: '3.251 bài viết',
    googleCategory: 'Quán cà phê',
    phone: '+84 24 3928 8153',
    meals: ['Breakfast', 'Lunch', 'Dinner'],
    cuisines: ['Cafe', 'Vietnamese', 'Heritage Beverage'],
    dietary: ['Vegetarian Friendly'],
    dishes: ['Cà phê trứng', 'Cacao trứng'],
    badges: ['Lake Legend', 'Heritage View'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Breakfast', 'Lunch', 'Dinner'],
      cuisines: ['Cafe', 'Vietnamese', 'Heritage Beverage'],
      dietary: ['Vegetarian Friendly'],
      dishes: ['Cà phê trứng', 'Cacao trứng'],
      badges: ['Lake Legend', 'Heritage View']
    },
    coordinates: latLngToSvgCoords(21.0322, 105.8511),
    geoCoordinates: { lat: 21.0322, lng: 105.8511 },
    googleMapsUrl:
      'https://www.google.com/maps/place/Cafe+Ph%E1%BB%91+C%E1%BB%95/@21.0322129,105.8462875,17z/data=!4m7!3m6!1s0x3135abbeed1a0639:0x1aa441a5b73b8bce!8m2!3d21.0322129!4d105.8510511!16s%2Fg%2F1tg4hvx2?entry=tts&hl=vi',
    topQuote:
      'Google Maps (4.3/5.0 • 3.251 bài viết): Ngôi nhà cổ ẩn sau con ngõ 11 Hàng Gai với ban công tầng thượng ngắm trọn Hồ Gươm & Tháp Rùa cùng cà phê trứng và cacao trứng béo mịn.',
    imageUrl:
      'https://lh3.googleusercontent.com/grass-cs/AABkmLdpNnI3fU3YRnQLYem7q9q9SuTNGvXT48Yt6wCgGIuWTmfO6QLh3aPma6W4rRHDlNzlO8XXZUHoSh9WUq5s39q8nIhB0CDtLdWDhauBI96PzMio8dwNfjrrZKD0slNWQDd5OE-_tQ=w640-h400-k-no',
    imagePrompt:
      'Hidden rooftop egg coffee house at 11 Hàng Gai overlooking Hoàn Kiếm Lake and Turtle Tower in Hanoi Old Quarter.',
    openHours: '08:00–22:30',
    priceRange: '35.000 – 65.000 ₫',
    priceLevel: 1,
    simpleMacros: {
      dishName: 'Cà phê trứng Phố Cổ (1 ly)',
      calories: 232,
      protein: 5.4,
      carbs: 21.0,
      fat: 14.2
    }
  },
  ...SEED_SPOTS_25_TO_31.map(buildSeedPlace),
  ...SEED_SPOTS_32_TO_35.map(buildSeedPlace),
  ...[
    { zone: 'Cửa Đông' as Zone, lat: 21.0352, lng: 105.8468 },
    { zone: 'Nhà Thờ' as Zone, lat: 21.0296, lng: 105.8484 }
  ].map((slot, idx): Place => {
    const pinNumber = 36 + idx;
    return {
      id: `place-${pinNumber}`,
      pinNumber,
      name: '',
      featuredDish: '',
      vietnameseDish: '',
      address: '',
      zone: slot.zone,
      avgRating: 0,
      rating: 0,
      reviewCount: 0,
      reviewsCount: 0,
      meals: [],
      cuisines: [],
      dietary: [],
      dishes: [],
      badges: [],
      filters: {
        establishmentType: 'Restaurants',
        mealTypes: [],
        cuisines: [],
        dietary: [],
        dishes: [],
        badges: []
      },
      coordinates: latLngToSvgCoords(slot.lat, slot.lng),
      geoCoordinates: { lat: slot.lat, lng: slot.lng },
      topQuote: '',
      imageUrl: '',
      imagePrompt: '',
      priceLevel: 1,
      isPlaceholder: true,
      simpleMacros: {
        dishName: '',
        calories: null,
        protein: null,
        carbs: null,
        fat: null
      }
    };
  })
];

export const INITIAL_REVIEWS: Review[] = [];

export const INITIAL_CONTRIBUTORS: Contributor[] = [
  {
    id: 'contrib-1',
    uid: 'seed-curator-1',
    displayName: 'Nguyễn Minh Tuấn',
    role: 'Local Guide',
    badges: ['Hoàn Kiếm Native', 'Phố Cổ Historian', 'Broth Connoisseur'],
    verifiedReviewsCount: 42,
    neighborhood: 'Phố Hàng Bạc • 3rd Generation Resident'
  },
  {
    id: 'contrib-2',
    uid: 'seed-curator-3',
    displayName: 'Trần Mai Lan',
    role: 'Food Reviewer',
    badges: ['Top Reviewer', 'Morning Market Scout'],
    verifiedReviewsCount: 28,
    neighborhood: 'Phố Cửa Đông • Culinary Archivist'
  },
  {
    id: 'contrib-3',
    uid: 'seed-curator-5',
    displayName: 'Lê Hoàng Bách',
    role: 'Community Admin',
    badges: ['Hoàn Kiếm Native', 'Zero-Sponsor Auditor'],
    verifiedReviewsCount: 64,
    neighborhood: 'Phố Tràng Tiền • Heritage Preservation'
  }
];
