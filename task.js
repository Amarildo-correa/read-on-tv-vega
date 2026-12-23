import {HeadlessEntryPointRegistry} from '@amazon-devices/headless-task-manager';
import {receberSemTela} from './src/app/notificacoes';

// O id é o do [[components.task]] no manifest.toml.
HeadlessEntryPointRegistry.registerHeadlessEntryPoint(
  'com.readontv.vega.amazon-device-messaging-receiver::doTask',
  () => receberSemTela,
);
