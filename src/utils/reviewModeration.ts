import { Language } from '../types';

const LINK_OR_DOMAIN_PATTERN =
  /(https?:\/\/|www\.|bit\.ly|tinyurl\.com|t\.me|zalo\.me|fb\.com|goo\.gl|[a-z0-9-]+\.(com|net|org|vn|io|co|xyz|click|info|shop|site|link|me)\b)/i;

const SPAM_PHONE_PATTERN = /\b\d{9,13}\b/;
const REPEATED_CHAR_PATTERN = /(.)\1{6,}/;

export function validateReviewText(raw: string, lang: Language): string | null {
  const text = (raw || '').trim();
  if (text.length < 10) {
    return lang === 'vn'
      ? 'Nhận xét hơi ngắn — vui lòng viết ít nhất 10 ký tự chia sẻ trải nghiệm thực tế của bạn.'
      : 'Review is too short — please write at least 10 characters about your visit.';
  }
  if (LINK_OR_DOMAIN_PATTERN.test(text)) {
    return lang === 'vn'
      ? 'Không được gắn link hoặc tên miền website trong nhận xét.'
      : 'Links and website domains are not allowed in reviews.';
  }
  if (SPAM_PHONE_PATTERN.test(text.replace(/[\s.-]/g, ''))) {
    return lang === 'vn'
      ? 'Vui lòng không đăng số điện thoại hoặc thông tin liên hệ trong nhận xét.'
      : 'Please do not post phone numbers or contact details in reviews.';
  }
  if (REPEATED_CHAR_PATTERN.test(text)) {
    return lang === 'vn'
      ? 'Nội dung có vẻ lặp ký tự — vui lòng chia sẻ nhận xét rõ ràng hơn.'
      : 'Text looks like repeated characters — please write a meaningful review.';
  }
  return null;
}
