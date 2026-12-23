import {HeadlessEntryPointRegistry} from '@amazon-devices/headless-task-manager';
import {responderConta} from './src/services/contaFireTv';

// O id é o do [[components.service]] no manifest.toml. O sistema o abre para ler o Account Login.
const ID = 'com.readontv.vega.interface.provider';

HeadlessEntryPointRegistry.registerHeadlessEntryPoint2(
  `${ID}::onStartService`,
  () => responderConta,
);
HeadlessEntryPointRegistry.registerHeadlessEntryPoint2(
  `${ID}::onStopService`,
  () => () => Promise.resolve(),
);
