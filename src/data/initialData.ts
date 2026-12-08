import { Place, Review, Contributor, Zone } from '../types';
import { latLngToSvgCoords } from '../utils/directory';
import cafeGiangImg from '../assets/images/regenerated_image_1793059695441.webp';
import phoBatDanImg from '../assets/images/regenerated_image_1793059706528.jpg';
import vuaChaCaImg from '../assets/images/vua_cha_ca_ltk.jpg';
import bunChaDacKimImg from '../assets/images/regenerated_image_1793059697865.png';
import banhMi25Img from '../assets/images/regenerated_image_1793059709504.jpg';
import nomBoKhoImg from '../assets/images/regenerated_image_1793059710712.jpg';

export const INITIAL_PLACES: Place[] = [
  {
    id: 'place-1',
    pinNumber: 1,
    name: 'Café Giảng',
    featuredDish: 'Cà phê trứng (Egg coffee • VDD SFF-113060)',
    vietnameseDish: 'Cà phê trứng (Egg coffee • VDD SFF-113060)',
    address: '39 Nguyễn Hữu Huân / 57 Tràng Tiền, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    avgRating: 4.6,
    rating: 4.6,
    reviewCount: 207,
    reviewsCount: 207,
    googleReviewsText: '207 bài viết',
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
    coordinates: { x: 420, y: 190 },
    geoCoordinates: { lat: 21.0251, lng: 105.8537 },
    embedMapUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2658.8497622156974!2d105.85222222483267!3d21.026457839214668!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab003922108f%3A0x52b57410d0dd2bc7!2zQ2Fmw6kgR2nhuqNuZw!5e0!3m2!1svi!2s!4v1793098734501!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Caf%C3%A9+Gi%E1%BA%A3ng+39+Nguy%E1%BB%85n+H%E1%BB%AFu+Hu%C3%A2n+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    topQuote:
      'Google Maps (4.6/5.0 • 207 bài viết) & Viện Dinh Dưỡng VDD SFF-113060 (228.8 Kcal): Cà phê trứng chuẩn vị Hà Nội từ 1946 với 55g lòng đỏ trứng gà đánh bông (179.6 Kcal), 15g sữa đặc (49.1 Kcal) và 10g cà phê đen đậm đà.',
    imageUrl: cafeGiangImg,
    imagePrompt:
      'Traditional Hanoi egg coffee in a small glass cup nestled inside a warm water bowl, golden foam on top with vintage ceramic floor and wooden stool ambiance.',
    openHours: '07:00–20:00 (Thứ Sáu–CN: 07:00–21:30)',
    priceRange: '35,000 - 55,000 VND',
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
    reviewCount: 5714,
    reviewsCount: 5714,
    googleReviewsText: '5.714 bài viết',
    googleCategory: 'Nhà hàng phở',
    meals: ['Breakfast', 'Dinner'],
    cuisines: ['Vietnamese', 'Soups', 'Street Food'],
    dietary: ['Halal'],
    dishes: ['Phở', 'Phở bò tái'],
    badges: ["Travelers' Choice", 'Michelin Bib Gourmand'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Breakfast', 'Dinner'],
      cuisines: ['Vietnamese', 'Soups', 'Street Food'],
      dietary: ['Halal'],
      dishes: ['Phở', 'Phở bò tái'],
      badges: ["Travelers' Choice", 'Michelin Bib Gourmand']
    },
    coordinates: { x: 250, y: 160 },
    geoCoordinates: { lat: 21.0336, lng: 105.8465 },
    embedMapUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.9764409575464!2d105.84164914239136!3d21.033628637809365!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abbdd58dba3b%3A0x5e1e2c89bfc598b!2zUGjhu58gR2lhIFRydXnhu4FuIELDoXQgxJDDoG4!5e0!3m2!1svi!2s!4v1793098592805!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Ph%E1%BB%9F+Gia+Truy%E1%BB%81n+B%C3%A1t+%C4%90%C3%A0n+49+B%C3%A1t+%C4%90%C3%A0n+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    topQuote:
      'Google Maps (4.3/5.0 • 5.714 bài viết) & Viện Dinh Dưỡng VDD HAN-113047 (441.7 Kcal): Nước dùng hầm xương trong vắt cùng 162g bánh phở (228.7 Kcal), 64g thịt bò loại I (75.6 Kcal), 42g bánh quẩy (123.8 Kcal) và hành lá.',
    imageUrl: phoBatDanImg,
    imagePrompt:
      'Steaming bowl of northern Hanoi beef pho with scallions, clear amber broth, tender rare flank slices, set on a low sidewalk table in Hanoi Old Quarter.',
    openHours: '06:00–11:00 & 17:00–21:30',
    priceRange: '50,000 - 70,000 VND',
    priceLevel: 2
  },
  {
    id: 'place-3',
    pinNumber: 3,
    name: 'Vua Chả Cá - 09 Lý Thường Kiệt',
    featuredDish: 'Chả cá lã vọng (Rice vermicelli with fried fish-paste • VDD SFF-111017)',
    vietnameseDish: 'Chả cá lã vọng (Rice vermicelli with fried fish-paste • VDD SFF-111017)',
    address: '9 Lý Thường Kiệt, Phan Chu Trinh (Cửa Nam), Hoàn Kiếm, Hà Nội',
    zone: 'French Quarter',
    avgRating: 4.8,
    rating: 4.8,
    reviewCount: 6456,
    reviewsCount: 6456,
    googleReviewsText: '6.456 bài viết',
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
    embedMapUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d14896.450006472234!2d105.83618323833927!3d21.028184073487694!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab59c1a0c6c5%3A0xdfacac4d3c20b9fb!2zVnVhIENo4bqjIEPDoSAtIDA5IEzDvSBUaMaw4budbmcgS2nhu4d0!5e0!3m2!1svi!2s!4v1793098969207!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Vua+Ch%E1%BA%A3+C%C3%A1+-+09+L%C3%BD+Th%C6%B0%E1%BB%9Dng+Ki%E1%BB%87t+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    topQuote:
      'Google Maps (4.8/5.0 • 6.456 bài viết) & Viện Dinh Dưỡng VDD SFF-111017 (666.1 Kcal): 144g cá lăng rán đảo nóng tại bàn cùng 22g thì là, 49g hành hoa, 33g lạc rang, 227g bún tươi và 59g mắm tôm chanh đường.',
    imageUrl: vuaChaCaImg,
    imagePrompt:
      'Vua Chả Cá - 09 Lý Thường Kiệt warm brick storefront and traditional Hanoi grilled fish dining hall in Hoàn Kiếm.',
    openHours: '10:00–14:30 & 17:00–22:00',
    priceRange: '150,000 - 250,000 VND',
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
    reviewCount: 8548,
    reviewsCount: 8548,
    googleReviewsText: '8.548 bài viết',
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
    embedMapUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.0109140427608!2d105.8482095!3d21.0322493!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abbe40899a17%3A0x9aa20a2ad5a0f0e4!2zQsO6biBDaOG6oyDEkOG6r2MgS2lt!5e0!3m2!1svi!2s!4v1793098431449!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=B%C3%BAn+Ch%E1%BA%A3+%C4%90%E1%BA%AFc+Kim+1+H%C3%A0ng+M%C3%A0nh+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    topQuote:
      'Google Maps (3.9/5.0 • 8.548 bài viết) & Viện Dinh Dưỡng: Bún chả than hoa HAN-113016 (1.230,6 Kcal • 163g chả nướng, 397g bún) và Bún nem cua bể SFF-113017 (596,3 Kcal • 90g nem cua bể giòn rụm, 300g bún).',
    imageUrl: bunChaDacKimImg,
    imagePrompt:
      'A generous Hanoi Bun Cha spread with grilled pork patties in amber nuoc cham broth, fresh aromatic mint and perilla herbs, vermicelli, and sliced papaya.',
    openHours: '09:00–21:00',
    priceRange: '70,000 - 120,000 VND',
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
    reviewCount: 17796,
    reviewsCount: 17796,
    googleReviewsText: '17.796 bài viết',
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
    embedMapUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.9142216944356!2d105.84371144239188!3d21.036117937719098!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab74bb3716b5%3A0xebfbc0d84354deb3!2sBanh%20Mi%2025!5e0!3m2!1svi!2s!4v1793098786105!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Banh+Mi+25+25+H%C3%A0ng+C%C3%A1+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    topQuote:
      'Google Maps (4.5/5.0 • 17.796 bài viết) & Viện Dinh Dưỡng VDD HAN-112048 (678.8 Kcal): 71g bánh mì nướng giòn (177.5 Kcal), 65g pate gan (212 Kcal), 38g thịt nguội (120.9 Kcal), 30g thịt ba chỉ rán (98.5 Kcal), ruốc và dưa chuột.',
    imageUrl: banhMi25Img,
    imagePrompt:
      'Freshly toasted Vietnamese banh mi sandwich overflowing with seasoned pork, pickled carrots, cilantro sprigs, and pate on rustic kraft paper wrapper.',
    openHours: '07:00–21:00',
    priceRange: '35,000 - 65,000 VND',
    priceLevel: 1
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
    reviewCount: 1703,
    reviewsCount: 1703,
    googleReviewsText: '1.703 bài viết',
    googleCategory: 'Nhà hàng',
    phone: '+84 904 656 708',
    website: 'foody.vn',
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Street Food', 'Healthy', 'Snacks'],
    dietary: ['Gluten Free Options'],
    dishes: ['Nộm', 'Nộm bò khô'],
    badges: ['Lake Legend'],
    filters: {
      establishmentType: 'Restaurants',
      mealTypes: ['Lunch', 'Dinner'],
      cuisines: ['Street Food', 'Healthy', 'Snacks'],
      dietary: ['Gluten Free Options'],
      dishes: ['Nộm', 'Nộm bò khô'],
      badges: ['Lake Legend']
    },
    coordinates: { x: 410, y: 260 },
    geoCoordinates: { lat: 21.032, lng: 105.853 },
    embedMapUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.015970152076!2d105.850440110323!3d21.03204698758584!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abc0728e68db%3A0x8243816075c118ac!2zTG9uZyBWaSBEdW5nIE7hu5ltIFRo4buLdCBCw7IgS2jDtA!5e0!3m2!1svi!2s!4v1793098536936!5m2!1svi!2s',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Long+Vi+Dung+N%E1%BB%99m+Th%E1%BB%8Bt+B%C3%B2+Kh%C3%B4+23+H%E1%BB%93+Ho%C3%A0n+Ki%E1%BA%BFm+H%C3%A0+N%E1%BB%99i',
    topQuote:
      'Google Maps (4.0/5.0 • 1.703 bài viết) & Viện Dinh Dưỡng VDD HAN-112061 (397.6 Kcal): 15 thành phần gồm 66g đu đủ, 180g nước trộn, 16g lạc rang, mề gà chiên, sụn rán, lách bò chiên, thịt bò hầm/luộc/khô và rau kinh giới.',
    imageUrl: nomBoKhoImg,
    imagePrompt:
      'Vibrant Vietnamese green papaya salad plate with dark cured dried beef jerky, roasted crushed peanuts, fresh Vietnamese herbs on small outdoor stools.',
    openHours: '08:30–23:30',
    priceRange: '35,000 - 60,000 VND',
    priceLevel: 1
  },
  ...[
    { zone: 'Đồng Xuân' as Zone, lat: 21.0382, lng: 105.8495 },
    { zone: 'Đồng Xuân' as Zone, lat: 21.0375, lng: 105.8508 },
    { zone: 'Cửa Nam' as Zone, lat: 21.0289, lng: 105.8438 },
    { zone: 'Cửa Nam' as Zone, lat: 21.0281, lng: 105.8446 },
    { zone: 'Tràng Tiền' as Zone, lat: 21.0246, lng: 105.8568 },
    { zone: 'Tràng Tiền' as Zone, lat: 21.0252, lng: 105.8554 },
    { zone: 'Phùng Hưng' as Zone, lat: 21.0332, lng: 105.8442 },
    { zone: 'Phùng Hưng' as Zone, lat: 21.0318, lng: 105.8445 },
    { zone: 'Tạ Hiện' as Zone, lat: 21.0347, lng: 105.8521 },
    { zone: 'Tạ Hiện' as Zone, lat: 21.0342, lng: 105.8529 },
    { zone: 'Hàng Buồm' as Zone, lat: 21.0355, lng: 105.8531 },
    { zone: 'Hàng Buồm' as Zone, lat: 21.0351, lng: 105.8542 },
    { zone: 'Chương Dương' as Zone, lat: 21.0324, lng: 105.8588 },
    { zone: 'Chương Dương' as Zone, lat: 21.0312, lng: 105.8594 },
    { zone: 'Lý Thường Kiệt' as Zone, lat: 21.0226, lng: 105.8524 }
  ].map((slot, idx): Place => {
    const pinNumber = 7 + idx;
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
  }),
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
    openHours: '09:00–21:00',
    priceRange: '~14.000 ₫',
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
    priceRange: '1-100.000 ₫',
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
  ...[
    { zone: 'Cửa Đông' as Zone, lat: 21.0352, lng: 105.8468 },
    { zone: 'Nhà Thờ' as Zone, lat: 21.0296, lng: 105.8484 }
  ].map((slot, idx): Place => {
    const pinNumber = 25 + idx;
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

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    placeId: 'place-1',
    placeName: 'Café Giảng',
    uid: 'seed-curator-2',
    authorName: 'Elena Rostova (Google Maps Local Guide)',
    author: 'Elena Rostova (Google Maps Local Guide)',
    isAnonymous: false,
    role: 'Visitor',
    rating: 4.6,
    comment:
      'Authentic 1946 egg coffee right in Hoàn Kiếm! The whipped egg yolk cream tastes like warm custard tiramisu floating over rich Vietnamese robusta. Well worth its 4.6/5.0 rating on Google Maps.',
    time: 'Google Maps Verified • 2 hours ago',
    isCurrentUser: false
  },
  {
    id: 'rev-2',
    placeId: 'place-1',
    placeName: 'Café Giảng',
    uid: 'seed-curator-1',
    authorName: 'Nguyễn Minh Tuấn',
    author: 'Nguyễn Minh Tuấn',
    isAnonymous: false,
    role: 'Local resident',
    rating: 4.8,
    comment:
      'Cà phê trứng chuẩn vị Hà Nội xưa, lớp kem trứng đánh bông mịn thơm mùi bơ mật ong mà không hề tanh, đặt trong bát nước ấm giữ nhiệt rất khéo.',
    time: 'Google Maps Verified • 5 hours ago',
    isCurrentUser: false
  },
  {
    id: 'rev-3',
    placeId: 'place-2',
    placeName: 'Phở Gia Truyền Bát Đàn',
    uid: 'seed-curator-1',
    authorName: 'Nguyễn Minh Tuấn',
    author: 'Nguyễn Minh Tuấn',
    isAnonymous: false,
    role: 'Local resident',
    rating: 4.3,
    comment:
      'Đúng vị nước dùng thanh ngọt từ xương ống của người Hà Nội xưa tại 49 Bát Đàn (5.714 đánh giá trên Google Maps). Xếp hàng tự phục vụ từ 6h30 sáng là nước phở ngọt và thịt bò mềm nhất!',
    time: 'Google Maps Verified • 6 hours ago',
    isCurrentUser: false
  },
  {
    id: 'rev-4',
    placeId: 'place-2',
    placeName: 'Phở Gia Truyền Bát Đàn',
    uid: 'seed-curator-6',
    authorName: 'Liam O’Connor',
    author: 'Liam O’Connor',
    isAnonymous: false,
    role: 'Visitor',
    rating: 4.4,
    comment:
      'Famous morning queue at 49 P. Bát Đàn. You order at the counter, pay, and carry your steaming bowl to a table. Clear, deeply aromatic beef broth with tender rare slices and crispy quẩy.',
    time: 'Google Maps Verified • 1 day ago',
    isCurrentUser: false
  },
  {
    id: 'rev-5',
    placeId: 'place-3',
    placeName: 'Vua Chả Cá - 09 Lý Thường Kiệt',
    uid: 'seed-curator-5',
    authorName: 'Lê Hoàng Bách',
    author: 'Lê Hoàng Bách',
    isAnonymous: false,
    role: 'Local resident',
    rating: 4.8,
    comment:
      'Xứng đáng 4.8/5.0 với 6.456 bài viết trên Google Maps! Chả cá lăng tươi chắc thịt đảo nóng tại bàn cùng thì là và hành hoa, mắm tôm đánh sủi bọt rất vừa vặn, phòng ăn có hệ thống hút mùi sạch sẽ.',
    time: 'Google Maps Verified • 1 day ago',
    isCurrentUser: false
  },
  {
    id: 'rev-6',
    placeId: 'place-3',
    placeName: 'Vua Chả Cá - 09 Lý Thường Kiệt',
    uid: 'seed-curator-7',
    authorName: 'Sophia Laurent',
    author: 'Sophia Laurent',
    isAnonymous: false,
    role: 'Visitor',
    rating: 4.9,
    comment:
      'Fantastic dining experience at 09 Lý Thường Kiệt! Staff help pan-fry the turmeric fish fillets with fresh dill and scallions right at your table. Great air conditioning and warm hospitality.',
    time: 'Google Maps Verified • 2 days ago',
    isCurrentUser: false
  },
  {
    id: 'rev-7',
    placeId: 'place-4',
    placeName: 'Bún Chả Đắc Kim',
    uid: 'seed-curator-4',
    authorName: 'Marcus Chen',
    author: 'Marcus Chen',
    isAnonymous: false,
    role: 'Visitor',
    rating: 3.9,
    comment:
      'Iconic corner spot at 1 P. Hàng Mành with 8,548 Google Maps reviews (3.9/5.0). Huge portions of smoky charcoal-grilled pork and massive crispy crab spring rolls (nem cua bể). Very lively Old Quarter vibe.',
    time: 'Google Maps Verified • 2 days ago',
    isCurrentUser: false
  },
  {
    id: 'rev-8',
    placeId: 'place-4',
    placeName: 'Bún Chả Đắc Kim',
    uid: 'seed-curator-3',
    authorName: 'Trần Mai Lan',
    author: 'Trần Mai Lan',
    isAnonymous: false,
    role: 'Local resident',
    rating: 4.0,
    comment:
      'Suất bún chả đầy ắp thịt chả viên và chả miếng nướng than hoa thơm lừng, nem cua bể giòn rụm. Ngồi tầng 1 hơi đông lúc giờ trưa nhưng lên đồ cực nhanh.',
    time: 'Google Maps Verified • 3 days ago',
    isCurrentUser: false
  },
  {
    id: 'rev-9',
    placeId: 'place-5',
    placeName: 'Bánh mì 25',
    uid: 'seed-curator-3',
    authorName: 'Trần Mai Lan',
    author: 'Trần Mai Lan',
    isAnonymous: false,
    role: 'Local resident',
    rating: 4.5,
    comment:
      'Quán bánh mì nổi tiếng nhất phố Hàng Cá với 17.796 bài viết trên Google Maps (4.5/5.0). Bánh mì giòn rụm, pate gan thơm béo ngậy, rau dưa sạch sẽ và có cả lựa chọn chay.',
    time: 'Google Maps Verified • 3 days ago',
    isCurrentUser: false
  },
  {
    id: 'rev-10',
    placeId: 'place-5',
    placeName: 'Bánh mì 25',
    uid: 'seed-curator-8',
    authorName: 'Hannah Weber',
    author: 'Hannah Weber',
    isAnonymous: false,
    role: 'Visitor',
    rating: 4.6,
    comment:
      'With 17,796+ Google reviews, Banh Mi 25 lives up to the hype! Crispy warm baguette, rich liver pate, grilled pork, and fresh herbs. Seating lounge across the street is super convenient.',
    time: 'Google Maps Verified • 4 days ago',
    isCurrentUser: false
  },
  {
    id: 'rev-11',
    placeId: 'place-6',
    placeName: 'Long Vi Dung Nộm Thịt Bò Khô',
    uid: 'seed-curator-1',
    authorName: 'Nguyễn Minh Tuấn',
    author: 'Nguyễn Minh Tuấn',
    isAnonymous: false,
    role: 'Local resident',
    rating: 4.0,
    comment:
      'Quán nộm bò khô gắn liền tuổi thơ người Hà Nội ngay phố Hồ Hoàn Kiếm / 23 Hàng Bạc (4.0/5.0 • 1.703 bài viết). Nộm đu đủ giòn sần sật, thịt bò khô và lá lách rim đậm vị, gọi thêm đĩa bánh bột lọc là chuẩn bài.',
    time: 'Google Maps Verified • 5 days ago',
    isCurrentUser: false
  },
  {
    id: 'rev-12',
    placeId: 'place-6',
    placeName: 'Long Vi Dung Nộm Thịt Bò Khô',
    uid: 'seed-curator-9',
    authorName: 'Daniel Park',
    author: 'Daniel Park',
    isAnonymous: false,
    role: 'Visitor',
    rating: 4.1,
    comment:
      'Bustling street-side institution steps from Hoàn Kiếm Lake. The green papaya salad with spiced beef jerky, roasted peanuts, and sweet-sour dressing is super refreshing.',
    time: 'Google Maps Verified • 6 days ago',
    isCurrentUser: false
  }
];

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
