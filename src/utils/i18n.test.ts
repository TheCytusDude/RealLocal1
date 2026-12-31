import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTranslations,
  translateMealLabel,
  translateCuisineLabel,
  translateDietaryLabel,
  translateRoleLabel,
  translateZoneLabel,
  formatZoneOptionLabel
} from './i18n';

test('getTranslations: EN and VN bundles share identical sections and non-empty string keys', () => {
  const en = getTranslations('en');
  const vn = getTranslations('vn');

  const enSections = Object.keys(en).sort();
  const vnSections = Object.keys(vn).sort();
  assert.deepEqual(enSections, vnSections);

  for (const section of enSections as Array<keyof typeof en>) {
    const enKeys = Object.keys(en[section]).sort();
    const vnKeys = Object.keys(vn[section]).sort();
    assert.deepEqual(enKeys, vnKeys, `Mismatched keys in section ${String(section)}`);

    for (const key of enKeys) {
      const enVal = (en[section] as Record<string, string>)[key];
      const vnVal = (vn[section] as Record<string, string>)[key];
      assert.equal(typeof enVal, 'string');
      assert.equal(typeof vnVal, 'string');
      assert.ok(enVal.trim().length > 0, `Empty EN string at ${String(section)}.${key}`);
      assert.ok(vnVal.trim().length > 0, `Empty VN string at ${String(section)}.${key}`);
    }
  }
});

test('i18n option and role translators translate cleanly between EN and VN', () => {
  assert.equal(translateMealLabel('Breakfast', 'en'), 'Breakfast');
  assert.equal(translateMealLabel('Breakfast', 'vn'), 'Bữa sáng');
  assert.equal(translateMealLabel('Lunch', 'vn'), 'Bữa trưa');
  assert.equal(translateMealLabel('Dinner', 'vn'), 'Bữa tối');

  assert.equal(translateCuisineLabel('Street Food', 'en'), 'Street Food');
  assert.equal(translateCuisineLabel('Street Food', 'vn'), 'Đường phố');
  assert.equal(translateCuisineLabel('Cafe', 'vn'), 'Cà phê');
  assert.equal(translateCuisineLabel('Dessert', 'en'), 'Dessert');
  assert.equal(translateCuisineLabel('Dessert', 'vn'), 'Tráng miệng');

  assert.equal(translateDietaryLabel('Vegetarian Friendly', 'en'), 'Vegetarian Friendly');
  assert.equal(translateDietaryLabel('Vegetarian Friendly', 'vn'), 'Có món chay');

  assert.equal(translateRoleLabel('Local resident', 'en'), 'Local resident');
  assert.equal(translateRoleLabel('Local resident', 'vn'), 'Người Hà Nội');
  assert.equal(translateRoleLabel('Visitor', 'vn'), 'Thực khách');

  assert.equal(translateZoneLabel('Old Quarter', 'en'), 'Old Quarter');
  assert.equal(translateZoneLabel('Old Quarter', 'vn'), 'Phố Cổ');
  assert.equal(translateZoneLabel('Lake Area', 'vn'), 'Khu vực Bờ Hồ');
  assert.equal(translateZoneLabel('French Quarter', 'vn'), 'Khu Phố Pháp');
  assert.equal(translateZoneLabel('Nhà Thờ', 'en'), 'Cathedral Quarter');
  assert.equal(translateZoneLabel('Nhà Thờ', 'vn'), 'Nhà Thờ');
  assert.equal(translateZoneLabel('Đồng Xuân', 'vn'), 'Đồng Xuân');

  assert.equal(
    formatZoneOptionLabel({ value: 'Old Quarter', label: 'Old Quarter (Phố Cổ)' }, 'en'),
    'Old Quarter'
  );
  assert.equal(
    formatZoneOptionLabel({ value: 'Old Quarter', label: 'Old Quarter (Phố Cổ)' }, 'vn'),
    'Phố Cổ'
  );
  assert.equal(
    formatZoneOptionLabel({ value: 'Đồng Xuân', label: 'Đồng Xuân' }, 'vn'),
    'Đồng Xuân'
  );
});
