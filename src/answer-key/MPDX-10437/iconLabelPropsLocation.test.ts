import fs from 'fs';
import path from 'path';
import * as supervisorHelpers from 'src/components/HrTools/MpdSupervisorReport/helpers';

// MPDX-10437 AC6: iconLabelProps lives in src/components/HrTools/Shared/, not in
// the Supervisor Report's helpers. The spec fixes the folder, not the file
// name, so this finds the Shared module that exports it.

const sharedDir = path.join(process.cwd(), 'src/components/HrTools/Shared');

const findSharedModules = (): string[] =>
  fs
    .readdirSync(sharedDir)
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .map((name) => path.join(sharedDir, name))
    .filter((file) =>
      /export\s+(const|function)\s+iconLabelProps\b/.test(
        fs.readFileSync(file, 'utf8'),
      ),
    );

describe('MPDX-10437 iconLabelProps location', () => {
  it('AC6: is exported from one module in HrTools/Shared', () => {
    const modules = findSharedModules();
    expect(modules).toHaveLength(1);

    const { iconLabelProps } = jest.requireActual(modules[0]);
    expect(iconLabelProps('Some label')).toEqual({
      role: 'img',
      'aria-hidden': false,
      'aria-label': 'Some label',
    });
  });

  it('AC6: is no longer exported from MpdSupervisorReport/helpers', () => {
    expect(supervisorHelpers).not.toHaveProperty('iconLabelProps');
  });
});
