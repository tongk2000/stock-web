import { describe, expect, it } from 'vitest';
import { mergeStoredSettings } from '@/lib/stored-settings';

const defaults = { volume: true, ma: [5, 20], bb: false };

describe('mergeStoredSettings', () => {
  it('null·빈 문자열이면 기본값 그대로', () => {
    expect(mergeStoredSettings(defaults, null)).toBe(defaults);
    expect(mergeStoredSettings(defaults, '')).toBe(defaults);
  });

  it('깨진 JSON이면 기본값 그대로', () => {
    expect(mergeStoredSettings(defaults, '{oops')).toBe(defaults);
  });

  it('옛 설정에 없는 키는 기본값으로 채운다', () => {
    expect(mergeStoredSettings(defaults, '{"bb":true}')).toEqual({ volume: true, ma: [5, 20], bb: true });
  });

  it('저장된 값이 기본값을 덮는다(배열은 통째로)', () => {
    expect(mergeStoredSettings(defaults, '{"ma":[60],"volume":false}')).toEqual({ volume: false, ma: [60], bb: false });
  });

  it('기본값 객체를 바꾸지 않는다', () => {
    mergeStoredSettings(defaults, '{"bb":true}');
    expect(defaults.bb).toBe(false);
  });
});
