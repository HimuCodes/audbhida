import {hardwareModels} from '../packages/hardware-models/models.mjs';
for(const [id,model] of Object.entries(hardwareModels)){
  console.log(`Auditing donor geometry: ${id}`);
  model.figure.auditFigure();
}
