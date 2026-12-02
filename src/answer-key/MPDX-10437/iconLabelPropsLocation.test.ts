import fs from 'fs';
import path from 'path';
import * as supervisorHelpers from 'src/components/HrTools/MpdSupervisorReport/helpers';

// MPDX-10437 AC6: iconLabelProps lives in src/components/HrTools/Shared/, not in
// the Supervisor Report. The spec fixes the folder, not the file name, so this
// finds the module under Shared that defines it.

const hrToolsDir = path.join(process.cwd(), 'src/components/HrTools');

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(fullPath);
    }
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [fullPath]
      : [];
  });

const definesIconLabelProps = (file: string) =>
  /(const|function)\s+iconLabelProps\b/.test(fs.readFileSync(file, 'utf8'));

describe('MPDX-10437 iconLabelProps location', () => {
  it('AC6: is exported from one module in HrTools/Shared', () => {
    const modules = sourceFiles(path.join(hrToolsDir, 'Shared')).filter(
      definesIconLabelProps,
    );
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

  it('AC6: is not defined anywhere in the Supervisor Report', () => {
    expect(
      sourceFiles(path.join(hrToolsDir, 'MpdSupervisorReport')).filter(
        definesIconLabelProps,
      ),
    ).toEqual([]);
  });
});
