import { describe, expect, it } from 'vitest';
import { mediaConfig } from '@/config/mediaConfig';
import { checkFile, describeImage, planResize, planSelection } from './imageCompression';

const limits = { maxWidth: 1000, maxHeight: 1000 };

describe('planResize', () => {
  it('keeps a picture that is already within both limits, however it is shaped', () => {
    expect(planResize(800, 600, limits)).toEqual({ action: 'keep' });
    expect(planResize(1000, 1000, limits)).toEqual({ action: 'keep' });
    expect(planResize(120, 900, limits)).toEqual({ action: 'keep' });
  });

  it('centre-crops a big landscape picture to a square and scales it to 1000 x 1000', () => {
    const plan = planResize(4000, 3000, limits);
    expect(plan).toEqual({
      action: 'resize',
      crop: { x: 500, y: 0, width: 3000, height: 3000 },
      target: { width: 1000, height: 1000 },
    });
  });

  it('centre-crops a big portrait picture to a square', () => {
    const plan = planResize(3000, 4000, limits);
    expect(plan).toMatchObject({ action: 'resize', crop: { x: 0, y: 500, width: 3000, height: 3000 }, target: { width: 1000, height: 1000 } });
  });

  it('scales a big square down without cropping', () => {
    expect(planResize(2000, 2000, limits)).toEqual({
      action: 'resize',
      crop: { x: 0, y: 0, width: 2000, height: 2000 },
      target: { width: 1000, height: 1000 },
    });
  });

  it('never enlarges: only one side too big gives a smaller square, not 1000 x 1000', () => {
    expect(planResize(1500, 600, limits)).toMatchObject({
      action: 'resize',
      crop: { x: 450, y: 0, width: 600, height: 600 },
      target: { width: 600, height: 600 },
    });
  });

  it('follows the shape of the limits when they are not square', () => {
    const plan = planResize(4000, 4000, { maxWidth: 800, maxHeight: 400 });
    expect(plan).toMatchObject({ action: 'resize', crop: { width: 4000, height: 2000 }, target: { width: 800, height: 400 } });
  });

  it('uses the numbers in mediaConfig by default (1000 x 1000)', () => {
    expect(mediaConfig.image.maxWidth).toBe(1000);
    expect(mediaConfig.image.maxHeight).toBe(1000);
  });
});

describe('planSelection (the piece picked in the crop step)', () => {
  it('cuts out exactly the piece that was picked', () => {
    expect(planSelection(4000, 3000, { x: 200, y: 100, width: 1000, height: 1000 }, limits)).toEqual({
      action: 'resize',
      crop: { x: 200, y: 100, width: 1000, height: 1000 },
      target: { width: 1000, height: 1000 },
    });
  });

  it('scales a big piece down to fit the limits', () => {
    expect(planSelection(4000, 3000, { x: 0, y: 0, width: 2500, height: 2500 }, limits)).toMatchObject({
      action: 'resize',
      crop: { width: 2500, height: 2500 },
      target: { width: 1000, height: 1000 },
    });
  });

  it('never enlarges a small piece', () => {
    expect(planSelection(4000, 3000, { x: 10, y: 20, width: 400, height: 400 }, limits)).toMatchObject({
      action: 'resize',
      crop: { x: 10, y: 20, width: 400, height: 400 },
      target: { width: 400, height: 400 },
    });
  });

  it('forces a piece that sticks out back inside the picture', () => {
    expect(planSelection(1200, 1000, { x: 900, y: -30, width: 600, height: 1100 }, limits)).toMatchObject({
      crop: { x: 600, y: 0, width: 600, height: 1000 },
    });
    expect(planSelection(1200, 1000, { x: 1000, y: 800, width: 500, height: 500 }, limits)).toMatchObject({
      crop: { x: 700, y: 500, width: 500, height: 500 },
    });
  });

  it('rounds a fractional piece to whole pixels and never makes it empty', () => {
    expect(planSelection(2000, 2000, { x: 10.6, y: 20.4, width: 700.5, height: 0.2 }, limits)).toMatchObject({
      crop: { x: 11, y: 20, width: 701, height: 1 },
    });
  });

  it('keeps the file as it is when the whole picture is picked and it is already small enough', () => {
    expect(planSelection(800, 800, { x: 0, y: 0, width: 800, height: 800 }, limits)).toEqual({ action: 'keep' });
    // a whole picture that is too big still has to be scaled down
    expect(planSelection(2000, 2000, { x: 0, y: 0, width: 2000, height: 2000 }, limits)).toMatchObject({ action: 'resize' });
  });
});

describe('checkFile', () => {
  const rules = { acceptedMimeTypes: ['image/jpeg', 'image/png'], maxInputFileMB: 2 };

  it('accepts a supported type within the size limit', () => {
    expect(checkFile({ type: 'image/png', size: 1024 }, rules)).toBeNull();
  });

  it('refuses other file types', () => {
    expect(checkFile({ type: 'application/pdf', size: 1024 }, rules)).toMatchObject({ problem: 'not_image' });
    expect(checkFile({ type: 'image/gif', size: 1024 }, rules)?.message).toContain('JPEG, PNG');
  });

  it('refuses a file over the size limit, using the limit from the config', () => {
    expect(checkFile({ type: 'image/jpeg', size: 2 * 1024 * 1024 + 1 }, rules)).toMatchObject({ problem: 'too_big' });
    expect(checkFile({ type: 'image/jpeg', size: 2 * 1024 * 1024 }, rules)).toBeNull();
  });
});

describe('describeImage', () => {
  it('writes the size as "width × height, size"', () => {
    expect(describeImage({ width: 1000, height: 1000, bytes: 240 * 1024 })).toBe('1000 × 1000, 240 KB');
    expect(describeImage({ width: 800, height: 600, bytes: 2.5 * 1024 * 1024 })).toBe('800 × 600, 2.5 MB');
    expect(describeImage({ width: 10, height: 10, bytes: 100 })).toBe('10 × 10, 1 KB');
  });
});
