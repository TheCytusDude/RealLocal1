import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractCandidateDecimalCidsFromEmbedHtml,
  extractHexCidFromMapsUrl,
  extractInitEmbedJsonArray,
  extractMapsPreviewPlaceUrl,
  hexCidToDecimalString,
  inferDishAndTaxonomy,
  mapGooglePlacesApiV1Enrichment,
  parseGoogleMapsEmbedHtml,
  parseGoogleMapsPreviewJson,
  parseReviewCountText,
  upgradeGooglePhotoUrl
} from './gmapsEmbedParser';

const sampleRoot: unknown[] = new Array(22).fill(null);
sampleRoot[5] = [
  [[2, 'spotlit']],
  null,
  null,
  [[null, null, null, null, null, null, null, null, null, null, null, null, null, [[['3545928489024402835', '4266735986892775155'], '/g/11t29n2hwz', null, [210289113, 1058499351], null, null, null, null, null, null, null, null, null, null, 'gcid:restaurant']]]]
];
sampleRoot[7] = ['vi'];
const entryRow: unknown[] = new Array(36).fill(null);
entryRow[0] = [
  '0x3135ab2c733cb593:0x3b367dc6211e9ef3',
  'RuNam Phố Nhà Thờ, 13 P. Nhà Thờ, Hoàn Kiếm, Hà Nội, Việt Nam',
  [21.0289113, 105.8499351],
  '4266735986892775155'
];
entryRow[1] = 'RuNam Phố Nhà Thờ';
entryRow[2] = ['13 P. Nhà Thờ', 'Hoàn Kiếm', 'Hà Nội, Việt Nam'];
entryRow[3] = 4.300000190734863;
entryRow[4] = '669 bài viết';
entryRow[7] = '+84 24 3928 6697';
entryRow[11] = ['/url?q=http://caferunam.com/&opi=79508299', 'caferunam.com', null, 'tok'];
entryRow[12] = 'Nhà hàng';
entryRow[13] = '13 P. Nhà Thờ, Hoàn Kiếm, Hà Nội, Việt Nam';
entryRow[27] = 'ChIJk7U8cyyrNTER854eIcZ9Njs';
entryRow[35] = [
  [
    ['Thứ Hai', 1, [2026, 12, 14], [['07:00–23:00', [[7], [23]]]], 0, 1],
    ['Thứ Ba', 2, [2026, 12, 15], [['07:00–23:00', [[7], [23]]]], 0, 1]
  ],
  null,
  0,
  1
];
sampleRoot[21] = [null, null, null, entryRow];

const SAMPLE_EMBED_HTML = `<!DOCTYPE html><html><body><div id="mapDiv"></div>
<script nonce="abc">
function onEmbedLoad() {
  initEmbed(${JSON.stringify(sampleRoot)});
}
</script></body></html>`;

test('extractHexCidFromMapsUrl and hexCidToDecimalString convert Google Maps CIDs accurately', () => {
  const url =
    'https://www.google.com/maps/place/RuNam+Ph%E1%BB%91+Nh%C3%A0+Th%E1%BB%9D/@21.0289113,105.8499351,17z/data=!3m1!4b1!4m6!3m5!1s0x3135ab2c733cb593:0x3b367dc6211e9ef3!8m2!3d21.0289113!4d105.8499351';
  const cid = extractHexCidFromMapsUrl(url);
  assert.equal(cid, '0x3135ab2c733cb593:0x3b367dc6211e9ef3');
  assert.equal(hexCidToDecimalString(cid), '4266735986892775155');
  assert.equal(extractHexCidFromMapsUrl('https://maps.app.goo.gl/abc'), null);
});

test('parseGoogleMapsEmbedHtml extracts real Google Maps venue metadata with zero fabricated reviews', () => {
  const parsed = parseGoogleMapsEmbedHtml(
    SAMPLE_EMBED_HTML,
    'https://www.google.com/maps/place/RuNam/@21.0289,105.8499,17z'
  );
  assert.ok(parsed);
  assert.equal(parsed.scrapedName, 'RuNam Phố Nhà Thờ');
  assert.equal(parsed.address, '13 P. Nhà Thờ, Hoàn Kiếm, Hà Nội');
  assert.equal(parsed.zone, 'Nhà Thờ');
  assert.equal(parsed.lat, 21.0289);
  assert.equal(parsed.lng, 105.8499);
  assert.equal(parsed.rating, 4.3);
  assert.equal(parsed.reviewCount, 669);
  assert.equal(parsed.googleReviewsText, '669 bài viết');
  assert.equal(parsed.phone, '+84 24 3928 6697');
  assert.equal(parsed.website, 'caferunam.com');
  assert.equal(parsed.googleCategory, 'Nhà hàng');
  assert.equal(parsed.openHours, '07:00–23:00');
  assert.equal(parsed.googlePlaceId, 'ChIJk7U8cyyrNTER854eIcZ9Njs');
  assert.equal(parsed.featuredDish, 'Cà phê & Đồ uống');
  assert.deepEqual(parsed.recentReviews, []);
});

test('parseGoogleMapsEmbedHtml rejects /sorry CAPTCHA pages cleanly', () => {
  assert.equal(
    parseGoogleMapsEmbedHtml('<html><script>location="/sorry/index"</script></html>'),
    null
  );
  assert.equal(extractInitEmbedJsonArray('<html>no embed here</html>'), null);
  assert.equal(parseReviewCountText('17.841 bài viết'), 17841);
});

test('inferDishAndTaxonomy infers Vietnamese culinary taxonomy safely', () => {
  const ngan = inferDishAndTaxonomy('Ngan ngon Trâm', 'Nhà hàng Việt Nam');
  assert.equal(ngan.featuredDish, 'Bún ngan & Ngan cháy tỏi');
  assert.equal(ngan.priceLevel, 2);

  const pho = inferDishAndTaxonomy('Phở Bò Lâm', 'Nhà hàng phở');
  assert.equal(pho.featuredDish, 'Phở bò');
  assert.equal(pho.priceLevel, 1);
  assert.ok(pho.cuisines.includes('Soups'));
});

test('mapGooglePlacesApiV1Enrichment maps photos via server proxy, VND price range, and authentic reviews only', () => {
  const mapped = mapGooglePlacesApiV1Enrichment({
    displayName: { text: 'Ngan ngon Trâm' },
    formattedAddress: '42 P. Hàng Nón, Hoàn Kiếm, Hà Nội, Việt Nam',
    rating: 4.4,
    userRatingCount: 493,
    priceLevel: 'PRICE_LEVEL_MODERATE',
    priceRange: {
      startPrice: { currencyCode: 'VND', units: '100000' },
      endPrice: { currencyCode: 'VND', units: '200000' }
    },
    photos: [
      { name: 'places/ChIJ123/photos/abc1' },
      { name: 'places/ChIJ123/photos/abc2' },
      { name: 'invalid-path' }
    ],
    reviews: [
      {
        authorAttribution: { displayName: 'Minh Anh' },
        rating: 5,
        relativePublishTimeDescription: '2 tuần trước',
        originalText: { text: 'Ngan cháy tỏi rất thơm, nước chấm vừa miệng.' }
      },
      {
        authorAttribution: { displayName: 'Spammer' },
        rating: 5,
        relativePublishTimeDescription: '1 ngày trước',
        originalText: { text: 'Check out https://youtu.be/spam' }
      }
    ]
  });

  assert.equal(mapped.priceLevel, 2);
  assert.equal(mapped.priceRange, '100.000–200.000 ₫');
  assert.deepEqual(mapped.images, [
    '/api/gmaps-photo?name=places%2FChIJ123%2Fphotos%2Fabc1',
    '/api/gmaps-photo?name=places%2FChIJ123%2Fphotos%2Fabc2'
  ]);
  assert.equal(mapped.recentReviews.length, 1);
  assert.equal(mapped.recentReviews[0].authorName, 'Minh Anh');
});

test('parseGoogleMapsEmbedHtml extracts opening hours stored at entry[39] and maps Ấu Triệu to Nhà Thờ', () => {
  const tuLunRoot: unknown[] = new Array(22).fill(null);
  const tuLunEntry: unknown[] = new Array(40).fill(null);
  tuLunEntry[0] = [
    '0x3135ab95bba48edb:0x92bde777b0da13ff',
    'Phở bò Tư Lùn, 34 P. Ấu Triệu, Hoàn Kiếm, Hà Nội, Việt Nam',
    [21.028885, 105.848626],
    '10573862001389999103'
  ];
  tuLunEntry[1] = 'Phở bò Tư Lùn';
  tuLunEntry[2] = ['34 P. Ấu Triệu', 'Hoàn Kiếm', 'Hà Nội, Việt Nam'];
  tuLunEntry[3] = 4.1;
  tuLunEntry[4] = '648 bài viết';
  tuLunEntry[12] = 'Nhà hàng phở';
  tuLunEntry[13] = '34 P. Ấu Triệu, Hoàn Kiếm, Hà Nội, Việt Nam';
  tuLunEntry[27] = 'ChIJ246ku5WrNTER_xPasHfnvZI';
  tuLunEntry[39] = [
    [
      ['Thứ Hai', 1, [2026, 12, 14], [['06:30–10:00', [[6, 30], [10]]]], 0, 1],
      ['Thứ Ba', 2, [2026, 12, 15], [['06:30–10:00', [[6, 30], [10]]]], 0, 1]
    ]
  ];
  tuLunRoot[21] = [null, null, null, tuLunEntry];

  const html = `<script>initEmbed(${JSON.stringify(tuLunRoot)});</script>`;
  const parsed = parseGoogleMapsEmbedHtml(
    html,
    'https://www.google.com/maps/place/Ph%E1%BB%9F+b%C3%B2+T%C6%B0+L%C3%B9n/@21.028885,105.848626,17z'
  );
  assert.ok(parsed);
  assert.equal(parsed.scrapedName, 'Phở bò Tư Lùn');
  assert.equal(parsed.address, '34 P. Ấu Triệu, Hoàn Kiếm, Hà Nội');
  assert.equal(parsed.zone, 'Nhà Thờ');
  assert.equal(parsed.openHours, '06:30–10:00');
  assert.equal(parsed.featuredDish, 'Phở bò');
  assert.deepEqual(parsed.recentReviews, []);
});

test('inferDishAndTaxonomy distinguishes Bún bò Nam Bộ from Bún bò Huế and covers Hanoi dishes', () => {
  const namBo = inferDishAndTaxonomy('Bún Bò Nam Bộ Bách Phương', 'Nhà hàng Việt Nam');
  assert.equal(namBo.featuredDish, 'Bún bò Nam Bộ');

  const bunOc = inferDishAndTaxonomy('Bún Ốc Cổ Truyền', 'Quán ăn');
  assert.equal(bunOc.featuredDish, 'Bún ốc Hà Nội');

  const chao = inferDishAndTaxonomy('Cháo sườn sụn Huyền Anh', 'Quán ăn');
  assert.equal(chao.featuredDish, 'Cháo sườn & Cháo nóng');

  const banhGoi = inferDishAndTaxonomy('Bánh Gối Gốc Đa', 'Quán ăn vặt');
  assert.equal(banhGoi.featuredDish, 'Bánh gối & Đồ ăn vặt');
});

test('extractCandidateDecimalCidsFromEmbedHtml ranks categorical search CIDs by coordinate proximity and Hoan Kiem priority', () => {
  const catRoot: unknown[] = new Array(22).fill(null);
  catRoot[5] = [
    [[2, 'categorical-search-results-injection']],
    null,
    null,
    [
      [
        null,
        null,
        null,
        null,
        [
          [['1', '18299566942459583601'], '/g/hcmc', null, [107782314, 1067010998], null, 'gcid:cafe'],
          [['2', '10889956730703287072'], '/g/xoiyen', null, [210337304, 1058545200], null, 'gcid:vietnamese_restaurant'],
          [['3', '1751924949385798969'], '/g/congnhatho', null, [210288138, 1058496411], null, 'gcid:coffee_shop']
        ]
      ]
    ]
  ];
  const html = `<script>initEmbed(${JSON.stringify(catRoot)});</script>`;

  // Without target coords: Hoàn Kiếm results come first, filtering HCMC last
  const noCoords = extractCandidateDecimalCidsFromEmbedHtml(html);
  assert.deepEqual(noCoords, ['10889956730703287072', '1751924949385798969', '18299566942459583601']);

  // With target coords near Nhà Thờ: Cộng Nhà Thờ ranks first
  const nearNhaTho = extractCandidateDecimalCidsFromEmbedHtml(html, 21.0289, 105.8495);
  assert.equal(nearNhaTho[0], '1751924949385798969');
});

test('extractMapsPreviewPlaceUrl & upgradeGooglePhotoUrl extract clean Google Maps photos without avatars or video streams', () => {
  const sampleHtml = `<link href="/maps/preview/place?authuser=0&amp;hl=vi&amp;q=Pho&amp;pb=!1m5" as="fetch">`;
  assert.equal(
    extractMapsPreviewPlaceUrl(sampleHtml),
    'https://www.google.com/maps/preview/place?authuser=0&hl=vi&q=Pho&pb=!1m5'
  );
  assert.equal(extractMapsPreviewPlaceUrl('<html>/sorry/index</html>'), null);

  assert.equal(
    upgradeGooglePhotoUrl('https://lh3.googleusercontent.com/grass-cs/ABC123xyz=w203-h270-k-no'),
    'https://lh3.googleusercontent.com/grass-cs/ABC123xyz=w800-h500-k-no'
  );
  assert.equal(
    upgradeGooglePhotoUrl('https://lh3.googleusercontent.com/ogw/default-user=s83'),
    null
  );
  assert.equal(
    upgradeGooglePhotoUrl('https://lh3.googleusercontent.com/a-/ALV-UjV6ys=s120'),
    null
  );
  assert.equal(
    upgradeGooglePhotoUrl('https://lh3.googleusercontent.com/grass-cs/VID123=m18'),
    null
  );
});

test('parseGoogleMapsPreviewJson extracts real Google Maps photos, authentic diner reviews, and price range', () => {
  const info: unknown[] = new Array(210).fill(null);
  info[4] = [null, null, null, [null, '648 bài viết'], null, null, null, 4.1, 648];
  info[9] = [null, null, 21.028885, 105.848626];
  info[11] = 'Phở bò Tư Lùn';
  info[13] = ['Nhà hàng phở'];
  info[18] = 'Phở bò Tư Lùn, 34 P. Ấu Triệu, Hoàn Kiếm, Hà Nội, Việt Nam';
  info[72] = [
    [
      ['id1', 10, 12, null, null, null, ['https://lh3.googleusercontent.com/grass-cs/PHOTO1=w86-h114-k-no']],
      ['id2', 10, 10, null, null, null, ['https://lh3.googleusercontent.com/grass-cs/VID1=w203-h360-k-no'], null, null, null, null, null, null, null, null, null, null, null, null, null, 'Video']
    ]
  ];
  info[51] = [
    [
      ['id3', 10, 12, null, null, null, ['https://lh3.googleusercontent.com/gps-cs-s/PHOTO2=w203-h152-k-no']]
    ]
  ];
  info[175] = [
    null, null, null, null, null, null, null, null, null,
    [
      [
        [
          [[
            'rev1',
            [null, null, null, null, [null, null, null, null, null, ['Hải Trịnh', null, null, null, null, null, null, null, null, null, ['Local Guide · 299 bài đánh giá']]], null, '3 tháng trước'],
            [[4], null, null, null, null, null, null, null, null, null, null, null, null, null, null, [['Phở ở đây đậm vị, một bát rất đầy đặn và nhiều thịt.']]],
            [],
            ['1–100.000 ₫']
          ]]
        ]
      ]
    ]
  ];
  info[203] = [[['Thứ Ba', 2, [2026, 12, 15], [['06:30–10:00', [[6, 30], [10]]]], 0, 1]]];

  const payload = `)]}'\n${JSON.stringify([null, null, null, null, null, null, info])}`;
  const parsed = parseGoogleMapsPreviewJson(payload);
  assert.ok(parsed);
  assert.equal(parsed.scrapedName, 'Phở bò Tư Lùn');
  assert.equal(parsed.address, '34 P. Ấu Triệu, Hoàn Kiếm, Hà Nội');
  assert.equal(parsed.openHours, '06:30–10:00');
  assert.equal(parsed.priceRange, '1–100.000 ₫');
  assert.equal(parsed.priceLevel, 1);
  assert.deepEqual(parsed.images, [
    'https://lh3.googleusercontent.com/grass-cs/PHOTO1=w800-h500-k-no',
    'https://lh3.googleusercontent.com/gps-cs-s/PHOTO2=w800-h500-k-no'
  ]);
  assert.equal(parsed.recentReviews.length, 1);
  assert.equal(parsed.recentReviews[0].authorName, 'Hải Trịnh');
  assert.equal(parsed.recentReviews[0].rating, 4);
  assert.equal(parsed.recentReviews[0].role, 'Local resident');
});


