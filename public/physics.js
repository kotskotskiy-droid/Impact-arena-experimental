'use strict';
// A two-axle, planar tyre model. World velocity is integrated independently
// from body rotation; steering creates tyre forces and yaw rather than rotating velocity.
const CHASSIS={
 e30:{driveFront:0,frontBias:.51,grip:1.03,height:.77,spring:68,damping:13.5,frontStiffness:5.8,rearStiffness:6.6},
 focus:{driveFront:1,frontBias:.60,grip:1.02,height:.92,spring:56,damping:12.5,frontStiffness:6.1,rearStiffness:6.7},
 '850':{driveFront:1,frontBias:.58,grip:.98,height:1.02,spring:50,damping:11.8,frontStiffness:5.8,rearStiffness:6.5},
 tahoe:{driveFront:.44,frontBias:.55,grip:.89,height:1.5,spring:36,damping:9.3,frontStiffness:5.1,rearStiffness:5.7},
 hilux:{driveFront:.48,frontBias:.57,grip:.91,height:1.29,spring:43,damping:10.4,frontStiffness:5.4,rearStiffness:5.8},
 van:{driveFront:0,frontBias:.55,grip:.86,height:1.56,spring:35,damping:9.1,frontStiffness:5.0,rearStiffness:5.4}
};
const SPEED_KMH=.28;
const physClamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const physMix=(a,b,t)=>a+(b-a)*t;
function chassisState(c){
 for(const k of ['yawRate','steerAngle','pitch','pitchVel','roll','rollVel','slip','traction','loadFront'])if(!Number.isFinite(c[k]))c[k]=k==='traction'?1:k==='loadFront'?.5:0;
}
function tireEllipse(longitudinal,lateral,cap){
 const need=Math.hypot(longitudinal,lateral),f=need>cap?cap/Math.max(1e-5,need):1;
 return [longitudinal*f,lateral*f,f];
}
function suspensionStep(c,targetPitch,targetRoll,ch,dt){
 c.pitchVel+=((targetPitch-c.pitch)*ch.spring-c.pitchVel*ch.damping)*dt;
 c.rollVel+=((targetRoll-c.roll)*ch.spring-c.rollVel*ch.damping)*dt;
 c.pitch=physClamp(c.pitch+c.pitchVel*dt,-1.65,1.65);
 c.roll=physClamp(c.roll+c.rollVel*dt,-1.65,1.65);
}
// Automatic gearbox: wheel speed determines engine speed, upshifts interrupt
// torque briefly, and tall gears progressively reduce acceleration.
const GEAR_SPEEDS=[30,55,83,115,151,192],GEAR_FORCE=[.31,.253,.208,.172,.139,.111];
function transmissionStep(c,u,gas,brake,dt){
 const kmh=Math.max(0,u*SPEED_KMH),diesel=c.spec.engine==='hilux'||c.spec.engine==='truck',redline=(diesel?4800:7000)*(c.spec.rpmFactor||1),idle=diesel?770:880;
 c.gear=Number.isInteger(c.gear)&&c.gear>=1&&c.gear<=6?c.gear:1;
 c.shiftTime=Math.max(0,(c.shiftTime||0)-dt);c.redlineFlash=Math.max(0,(c.redlineFlash||0)-dt);
 let gear=c.gear,speedLimit=GEAR_SPEEDS[gear-1]*(diesel?.91:1)*(c.spec.rpmFactor||1);
 let ratio=physClamp(kmh/speedLimit,0,1.25),target=idle+(redline-idle)*Math.max(ratio,gas*.19);
 if(c.shiftTime<=0&&u>=-3){
  if(gear<6&&ratio>=.985&&gas>.32){c.gear++;c.shiftTime=.17;c.redlineFlash=.28;}
  else if(gear>1&&kmh<GEAR_SPEEDS[gear-2]*(diesel?.91:1)*(c.spec.rpmFactor||1)*.68){c.gear--;c.shiftTime=.14;}
 }
 if(c.gear!==gear){gear=c.gear;ratio=physClamp(kmh/(GEAR_SPEEDS[gear-1]*(diesel?.91:1)*(c.spec.rpmFactor||1)),0,1.25);target=idle+(redline-idle)*Math.max(ratio,gas*.15);}
 if(u<-4){c.gear=1;target=idle+(redline-idle)*Math.min(.8,-u*SPEED_KMH/37);}
 // Free-rev first, then the engine is loaded by the clutch and slipping wheels.
 const revving=c.launchPhase>0&&c.launchPhase<.30||c.sv32Revving;
 const dumping=c.launchPhase>=.30||c.sv32Dump>0;
 if(revving)target=idle+(redline-idle)*(.69+.12*gas);
 else if(dumping||c.wheelSpin>.10)target=Math.max(target,idle+(redline-idle)*(.38+.38*(c.wheelSpin||0)));
 if(c.powerSlide>.16&&u>15&&gas>.6)target=Math.max(target,idle+(redline-idle)*(.47+.28*c.powerSlide));
 c.rpm=physMix(Number.isFinite(c.rpm)?c.rpm:idle,physClamp(target,idle,redline*1.025),1-Math.exp(-dt*(revving?21:dumping?11:c.shiftTime>0?10:6.5)));
 c.redline=redline;c.displayGear=u<-4?'R':gear;
 const r=physClamp(c.rpm/redline,0,1),torque=.63+.37*Math.sin(r*Math.PI*.85);
 const limiter=ratio>1.02&&gas>.4;if(limiter)c.redlineFlash=.22;return GEAR_FORCE[gear-1]*torque*(c.spec.torqueFactor||1)*physMix(1,c.spec.powerFactor||1,physClamp(kmh/100,.2,1))*(c.shiftTime>0?.12:limiter?.25:1);
}

function vehicleStep(c,controls,dt,isPlayer=true){
 chassisState(c);
 const s=c.spec,base=CHASSIS[({coupe:'e30',sedan:'focus',wagon:'850',suv:'tahoe',pickup:'hilux',van:'van'})[s.bodyClass]]||CHASSIS.e30;
 const tune=physClamp(Number.isFinite(c.suspension)?c.suspension:.5,0,1),stiff=physMix(.60,1.70,tune);
 const drift=c.driftMode&&!c.trackRecovering;
 const ch={...base,driveFront:c.driftMode?0:s.drive==='FWD'?1:s.drive==='AWD'?.50:0,frontBias:s.frontBias||base.frontBias,height:s.height||base.height,spring:(c.truck||c.tanker||c.truckPlayer?24:base.spring)*stiff,damping:(c.truck||c.tanker||c.truckPlayer?7.6:base.damping)*Math.sqrt(stiff),grip:base.grip*physMix(.91,1.08,tune)*(Number.isFinite(c.customGrip)?c.customGrip:1),frontStiffness:base.frontStiffness*physMix(.88,1.13,tune),rearStiffness:base.rearStiffness*physMix(.88,1.13,tune)};
 const fx=Math.cos(c.a),fy=Math.sin(c.a),rx=-fy,ry=fx;
 const u=c.vx*fx+c.vy*fy,v=c.vx*rx+c.vy*ry,speed=Math.hypot(u,v);
 const gas=physClamp(Number(controls.gas)||0,0,1),brake=physClamp(Number(controls.brake)||0,0,1);
 const rawHandbrake=physClamp(Number(controls.handbrake)||0,0,1);
 const handbrake=c.driftMode?rawHandbrake*.68:rawHandbrake;
 const lastGas=c.rawThrottle||0;c.rawThrottle=gas;c.handbraking=handbrake;
 const rise=speed<45?3.2:8.5,fall=gas<(c.throttle||0)?13:rise;
 c.throttle=physMix(c.throttle||0,gas,1-Math.exp(-dt*fall));
 // A launch is an automatic clutch dump, not a torque fade from idle.
 if(lastGas<.24&&gas>.72&&speed<18&&brake<.12&&handbrake<.2)c.launchPhase=.001;
 const priorLaunch=c.launchPhase||0;
 if(priorLaunch>0){c.launchPhase=priorLaunch+dt;if(gas<.27||brake>.18||handbrake>.3||c.launchPhase>1.15||speed>75)c.launchPhase=0;}
 const revving=c.launchPhase>0&&c.launchPhase<.30||speed<20&&gas>.75&&rawHandbrake>.5,dumping=c.launchPhase>=.30||c.sv32Dump>0;
 if(dumping&&(priorLaunch<.30||c.sv32Dump>1.05)){c.launchSpin=1;c.clutch=.90;}
 c.launchSpin=Math.max(0,(c.launchSpin||0)-dt*(speed>66?2.4:1.05));
 if(gas<.22)c.launchSpin*=Math.exp(-dt*12);
 const drivenSpin=(c.launchSpin||0)*gas*physClamp(1-speed/93,0,1)*(s.drive==='AWD'?.59:1);
 c.wheelSpin=Math.max(drivenSpin,speed<22&&gas>.75&&brake>.7?.85:0);
 c.brakeLights=physMix(c.brakeLights||0,(brake>.05&&u>-5)||handbrake>.25?1:0,1-Math.exp(-dt*26));
 const clutchTarget=revving?0:dumping?1:physClamp(speed/44,0,1)*.58+.42;
 c.clutch=physMix(c.clutch||0,gas>.04?clutchTarget:0,1-Math.exp(-dt*(revving?28:dumping?23:speed<46?3.2:9)));
 const clutch=revving?0:physClamp(c.clutch+physClamp(speed/62,0,1)*.28,0,1);
 if(lastGas>.32&&gas<.24)c.lift=1;else c.lift=Math.max(0,(c.lift||0)-dt*(gas>.25?6:1.05));
 const gearForce=transmissionStep(c,u,c.throttle,brake,dt);

 const steer=physClamp(Number(controls.steer)||0,-1.5,1.5);
 const steerJump=Math.abs(steer-(c.lastSteer||0));c.lastSteer=steer;
 c.turnSnap=Math.max((c.turnSnap||0)*Math.exp(-dt*2.8),physClamp(steerJump*.95,0,1));
 const hardCorner=physClamp((speed-47)/112,0,1)*physClamp((Math.abs(steer)-.30)/.65,0,1);
 const snapCorner=hardCorner*(.62+.38*c.turnSnap);
 const speedRatio=physClamp(speed/315,0,1);
 const human=c.id===0||(typeof coopActive==="function"&&coopActive()&&c.id===1);
 const steerScale=human?(settings.steerAnglePct??100)/100:1;
 const equipment=1+((s.steerFactor||1)-1)*(human?(settings.steerEquipmentPct??100)/100:1);
 // Keep the low-speed steering lock independent of throttle lift; at speed progressively reduce it.
 c.steerSpeedMem=gas>.15||speed<32?speed:Math.max(speed,(c.steerSpeedMem||speed)*Math.exp(-dt*1.1));
 const lockSpeed=Math.max(speed,c.steerSpeedMem),t=physClamp((lockSpeed-26)/265,0,1),curve=t*t*(3-2*t);
 const slow=human?1.02:.88,low=physClamp(slow*steerScale*equipment*physClamp(s.turn/2.85,.90,1.12),.45,1.36);
 const high=physClamp(.155*steerScale,.09,.28),maxSteer=physMix(low,high,curve);
 let targetSteer=physClamp(steer,-1,1)*maxSteer*(1-.06*(1-gas)*(1-curve));
 // Soft countersteer assistance with binary touch buttons: align the front
 // tyres with the sliding direction without taking steering away on entry.
 const currentBeta=Math.atan2(v,Math.max(15,Math.abs(u)));
 if(ch.driveFront===0&&gas>.40&&speed>45&&steer*currentBeta>0){
  const assist=physClamp((Math.abs(currentBeta)-.10)/.30,0,.72)*(c.powerSlide||0);
  targetSteer=physMix(targetSteer,physClamp(currentBeta*.85,-.72,.72),assist);
 }
 c.steerAngle=physMix(c.steerAngle,targetSteer,1-Math.exp(-dt*(speed>150?12:17)*(human?(Math.abs(steer)<.01?(settings.steerReturnPct??100):(settings.steerResponsePct??100))/100:1)));
 const sd=Math.sin(c.steerAngle),cd=Math.cos(c.steerAngle);
 const wb=s.length*(s.wheelbase||.61),lf=wb*(1-ch.frontBias),lr=wb*ch.frontBias;
 // Normal forces shift to the rear when accelerating and to the front under braking.
 const liftTransfer=ch.driveFront===1?(c.lift||0)*physClamp(speed/100,0,1)*.16:0;
 const frontLoad=physClamp(ch.frontBias-c.pitch*.155+liftTransfer+brake*.07,.24,.84),rearLoad=1-frontLoad;
 c.loadFront=frontLoad;
 // Taller, heavier cars experience more roll and more load-sensitive grip loss.
 const massScale=Math.pow(s.mass,-.42),lateralMass=Math.pow(s.mass,-.45),rollLoss=physClamp(1-Math.abs(c.roll)*.16*ch.height,.60,1);
 // Tyre load sensitivity: load grows with mass, but available lateral acceleration grows more slowly.
 const corneringResponse=Math.pow(s.mass,-.32)*physClamp(1.08-(ch.height-.77)*.10,.86,1.08);
 const gripCap=595*ch.grip*lateralMass*rollLoss*(drift?.81:1);
 const frontCap=gripCap*frontLoad,rearCap=gripCap*rearLoad;
 const turnDemand=physClamp(Math.abs(steer),0,1)*physClamp((speed-34)/115,0,1);
 const fwdPower=ch.driveFront===1?turnDemand*gas:0;
 const frontPush=ch.driveFront===1?snapCorner*gas:0;
 const fwdLift=ch.driveFront===1?physClamp(speed/105,0,1)*Math.max(Math.abs(steer)*.83,Math.abs(c.yawRate)*.48)*Math.max(c.lift||0,brake*.55):0;
 // Power oversteer: a driven rear axle saturates under combined drive and
 // steering. The spinning tyres stay slippery until throttle is reduced.
 const rearDriven=ch.driveFront===0||c.driftMode;
 const speedGate=physClamp((speed-40)/73,0,1),steerGate=physClamp((Math.abs(steer)-.22)/.62,0,1),throttleGate=physClamp((gas-.43)/.52,0,1);
 const slipAngle=Math.atan2(v,Math.max(13,Math.abs(u)));
 // A real power slide has to be initiated by steering and lateral load.
 // Side slip alone (a launch, bump or slight steering error) cannot latch a drift.
 const driftDemand=drift?physClamp(Number(controls.driftIntent)||0,-.68,.68):0;
 const commandedSlide=driftDemand&&u>25&&gas>.40?physClamp(Math.abs(driftDemand)/.48,0,1)*physClamp((speed-45)/65,0,1):0;
 const handSlide=drift?rawHandbrake*physClamp((speed-30)/75,0,1)*physClamp((Math.abs(steer)+Math.abs(slipAngle))/.42,0,1):0;
 const turnIntent=rearDriven&&!c.trackRecovering&&u>15?Math.max(commandedSlide,handSlide,physClamp(speedGate*steerGate*throttleGate*(c.driftMode?1.65:c.raceMode?.32:.78),0,1)):0;
 const previousSlide=c.powerSlide||0,steeringActive=Math.abs(steer)>.12;
 if(commandedSlide>.12)c.driftDir=Math.sign(driftDemand);else if(turnIntent>.14&&previousSlide<.20)c.driftDir=Math.sign(steer)||-Math.sign(slipAngle);
 const established=previousSlide>.23&&steeringActive&&c.driftDir&&Math.abs(slipAngle)>.12;
 const counterSteer=established&&steer*c.driftDir<-.12;
 const retained=established?speedGate*throttleGate*physClamp((Math.abs(slipAngle)-.12)/.34,0,1)*(counterSteer?.43:.74):0;
 const slideTarget=rearDriven&&!c.trackRecovering?Math.max(commandedSlide,handSlide,turnIntent*(counterSteer?.48:1),retained,drift&&gas>.25?previousSlide*physClamp((Math.abs(slipAngle)-.10)/.36,0,.84):0):0;
 // Build power oversteer across several tenths of a second. Return grip quickly
 // on throttle lift or straight steering, even if the accelerator stays down.
 const rate=slideTarget>previousSlide?2.6:drift?(gas<.18?1.65:1.10):!steeringActive?5.2:gas<.28?6.5:3.1;
 c.powerSlide=physMix(previousSlide,slideTarget,1-Math.exp(-dt*rate));
 if(c.powerSlide<.035)c.driftDir=0;
 const rearSlide=rearDriven?c.powerSlide:0;
 // Slip recovery has its own physical time constant. A driver can rotate the
 // chassis, but lateral momentum is retained until tyre forces dissipate it.
 const carryTarget=drift?Math.max(rearSlide*.82,physClamp((Math.abs(slipAngle)-.055)/.55,0,1),handSlide*.8):0;
 c.driftCarry=physMix(c.driftCarry||0,carryTarget,1-Math.exp(-dt*(carryTarget>(c.driftCarry||0)?4.2:1.05)));
 const carry=drift?c.driftCarry:0;

 // Throttle represents torque along the rolling direction. In a large sideslip,
 // there is almost no usable drive force until the tyres line up again.
 const alignment=speed>30?physClamp(Math.abs(u)/Math.max(speed,.001),0,1):1;
 const traction=speed>30?Math.pow(physClamp((alignment-(c.driftMode?.06:.20))/(c.driftMode?.94:.80),0,1),c.driftMode?.56:.95):1;
 c.traction=traction;
 const top=(c.boosting?s.boost:s.speed)*1.86*(isPlayer?1:.94);
 const absSpeedRatio=physClamp((speed>0?speed:0)/top,0,1);
 let longitudinal=c.throttle*clutch*s.accel*gearForce*massScale*(isPlayer?1:.94)*(c.boosting?1.38:1)*(1-drivenSpin*.24)*traction*Math.max(0,1-Math.pow(absSpeedRatio,5));
 if(c.tanker&&!c.tankerStopped&&longitudinal>0&&speed*SPEED_KMH>=80&&speed*SPEED_KMH<92)longitudinal*=1.05;
 if(c.truckPlayer&&longitudinal>0)longitudinal*=.62+.38*physClamp(speed/210,0,1);
 if(gas<.08&&u>8)longitudinal-=physClamp(u*(ch.driveFront===1?.19:.085),0,ch.driveFront===1?52:22)*(1-gas);
 
 let driveFront=c.driftMode?0:ch.driveFront,braking=false;
 if(brake>.001){
   if(u>9||(speed>32&&u>-14)){
     braking=true;driveFront=.65;
     longitudinal=-brake*290*physClamp(u/28,0,1)*massScale;
   }else{
     const reverseRatio=physClamp(-u/128,0,1);
     longitudinal=-brake*102*massScale*traction*physClamp((speed+10)/32,.32,1)*(1-Math.pow(reverseRatio,6));
   }
 }
 // Velocity at the front and rear contact patches.
 const fv=v+c.yawRate*lf,rv=v-c.yawRate*lr;
 const frontSide=fv*cd-u*sd;
 let frontLong=longitudinal*driveFront,rearLong=longitudinal*(1-driveFront);
 let frontLat=-frontSide*ch.frontStiffness*corneringResponse*(1-fwdPower*.53)*(1-frontPush*.47),rearLat=-rv*ch.rearStiffness*corneringResponse*(1-fwdLift*.80)*(1-rearSlide*.82);
 if(drift){
   // Lower lateral cornering stiffness during an established slide. The front
   // axle recovers progressively rather than instantly snapping the car onto rails.
   frontLat*=.84-carry*(Math.abs(steer)<.14?.60:.39);rearLat*=.84-carry*.55;
   const relax=1-Math.exp(-dt*(5.2-carry*2.35));
   c.driftFrontForce=physMix(c.driftFrontForce||0,frontLat,relax);
   c.driftRearForce=physMix(c.driftRearForce||0,rearLat,relax);
   frontLat=c.driftFrontForce;rearLat=c.driftRearForce;
 }else{c.driftFrontForce=frontLat;c.driftRearForce=rearLat;}

 // Front-wheel drive: under power the front tyres run wide; lifting shifts
 // the load to the front and briefly unloads the rear, creating lift-off oversteer.
 if(fwdLift>.01)frontLat*=1+fwdLift*.49;
 // During a powered high-speed corner, the driven rear axle reaches its grip
 // limit first. Gradual saturation permits a controllable slide rather than a snap.
 if(speed>150&&gas>.3&&Math.abs(steer)>.4){
    const over=physClamp((speed-150)/190,0,.85)*gas*Math.min(1,Math.abs(steer));
    if(ch.driveFront===0){rearLat*=1-over*.25;frontLat*=1-over*.04;}
    else if(ch.driveFront===1){rearLat*=1-over*.06;frontLat*=1-over*.19;}
    else{rearLat*=1-over*.19;frontLat*=1-over*.15;}
 }
 // The parking brake locks the rear axle without braking the front tyres.
 if(handbrake>0){
   rearLong=rearLong*(1-handbrake*(c.driftMode?.30:1))-handbrake*(c.driftMode?(gas>.35?33:68):140)*massScale*physClamp(Math.abs(u)/30,0,1)*Math.sign(u);
   rearLat*=1-.90*handbrake;
 }
 // A spinning tyre loses lateral stiffness more rapidly than forward
 // tractive effort. Do not take away all engine pull while sliding.
 if(rearSlide>.08)rearLat=physClamp(rearLat,-rearCap*(1-rearSlide*.71),rearCap*(1-rearSlide*.71));
 const frontDemand=frontLong,rearDemand=rearLong;
 [frontLong,frontLat]=tireEllipse(frontLong,frontLat,frontCap*(1-fwdPower*.20)*(1-frontPush*.46)*(1-carry*.33));
 [rearLong,rearLat]=tireEllipse(rearLong,rearLat,rearCap*(1-.27*handbrake)*(1-fwdLift*.70)*(1-rearSlide*.36)*(1-carry*.39));
 const spin=(d,f)=>gas>.15&&!braking?physClamp((Math.abs(d)-Math.abs(f))/(s.accel*.56),0,1):0;
 const motion=physClamp(speed/38,0,1),corner=physClamp((Math.abs(c.roll)-.25)*.33,0,.4)*motion;
 c.frontSlip=physClamp(Math.max(0,(Math.abs(frontSide)-12)/(45+speed*.18))*motion+spin(frontDemand,frontLong)+corner,0,1);
 c.rearSlip=physClamp(Math.max(0,(Math.abs(rv)-10)/(43+speed*.18))*motion+spin(rearDemand,rearLong)*(1-handbrake)+handbrake*physClamp(speed/65,0,1)+corner,0,1);
 // Slip is derived independently for the two driven axles: wheels can spin even while the car is at rest.
 c.frontSlip=physClamp(c.frontSlip+drivenSpin*(driveFront>.7?1:driveFront>0?.66:0)+frontPush*.30,0,1);
 c.rearSlip=physClamp(c.rearSlip+drivenSpin*(driveFront<.3?1:driveFront<1?.66:0)+rearSlide*.71,0,1);
 c.skidIntensity=Math.max(c.frontSlip,c.rearSlip);
 const frontBodyX=frontLong*cd-frontLat*sd,frontBodyY=frontLong*sd+frontLat*cd;
 let ax=frontBodyX+rearLong,ay=frontBodyY+rearLat;c.lateralAccel=ay;
 // A rolling tyre redirects momentum. The old model converted almost all
 // lateral scrub into longitudinal braking, especially at binary full lock.
 // Retain only realistic dissipative force in ordinary cornering, not in a
 // handbrake slide, high-angle drift, coasting, or braking.
 if(gas>.12&&brake<.01&&(handbrake<.05||c.driftMode)&&speed>35&&u>10){
   const sideX=-frontLat*sd,sideY=frontLat*cd+rearLat;
   const along=(sideX*u+sideY*v)/speed,absoluteSlip=Math.abs(slipAngle);
   const relief=drift?physClamp(.80-absoluteSlip*.29,.36,.80):physClamp(1-absoluteSlip/1.15,0,1)*(.96-.12*rearSlide);
   if(along<0){ax-=along*u/speed*relief;ay-=along*v/speed*relief;}
 }

 // World-space momentum is not reset when the heading changes.
 const rolling=.018+speed*.000074+(c.surfaceDrag||0)+(braking&&Math.abs(u)<20?brake*.55:0);
 c.vx+=(fx*ax+rx*ay-c.vx*rolling)*dt;c.vy+=(fy*ax+ry*ay-c.vy*rolling)*dt;
 const inertia=(s.length*s.length+s.width*s.width)/12*Math.pow(s.mass,.52);
 let torque=(frontBodyY*lf-rearLat*lr)/Math.max(1,inertia);
 if(fwdLift>.04&&u>20){
   const turnSign=Math.sign(Math.abs(steer)>.1?steer:c.yawRate);
   if(Math.abs(slipAngle)<.32)torque+=turnSign*fwdLift*3.3;
 }
 c.yawRate=(c.yawRate+torque*dt)*Math.exp(-dt*.46);
 // Slip-angle feedback models the front wheels' self-aligning moment.
 // The rear can rotate out, then hold a controllable angle instead of spinning
 // infinitely. Countersteer reduces the target angle; releasing gas restores grip.
 if(rearSlide>.10&&speed>42&&u>0&&c.driftDir&&!driftDemand){
   const dir=c.driftDir,counter=steer*dir<-.14;
   // No imposed drift angle when straightening. With full lock, target
   // angle grows only as the rear really loses grip, not on throttle alone.
   const targetSlip=-dir*(.07+(drift?.70:c.raceMode?.22:.34)*rearSlide)*(drift?Math.max(.38,physClamp(Math.abs(steer)/.55,0,1)):physClamp(Math.abs(steer)/.55,0,1))*(counter?(drift?.82:.45):1);
   const courseRate=(u*ay-v*ax)/Math.max(2500,speed*speed);
   const desiredYaw=courseRate+physClamp((slipAngle-targetSlip)*3.4,-1.7,1.7);
   const strength=(drift?(steeringActive?(counter?1.55:1.95)+rearSlide*1.4:.45):(2.8+rearSlide*2.6)*(steeringActive?1:.55));
   const correction=physClamp((desiredYaw-c.yawRate)*strength*dt,drift?-.045:-.085,drift?.045:.085);
   c.yawRate+=correction;
 }
 if(driftDemand&&speed>55&&u>18&&gas>.35){
   const courseRate=(u*ay-v*ax)/Math.max(2500,speed*speed);
   const targetSlip=-driftDemand,err=slipAngle-targetSlip;
   const desiredYaw=physClamp(courseRate+err*4.1,-2.9,2.9);
   const yawCorrection=physClamp((desiredYaw-c.yawRate)*(4.1+commandedSlide*2.3)*dt,-.085,.085);
   c.yawRate+=yawCorrection;
 }
 if(fwdLift>.08&&u>30&&steer*slipAngle<0&&Math.abs(slipAngle)>.25){
   const rate=(u*ay-v*ax)/Math.max(2500,speed*speed),goal=rate+(slipAngle+Math.sign(steer)*.25)*5;
   c.yawRate=physMix(c.yawRate,goal,1-Math.exp(-dt*9*fwdLift));
 }
 if(speed<65){
   const slowTarget=u*Math.tan(c.steerAngle)/Math.max(15,wb);
   c.yawRate=physMix(c.yawRate,slowTarget,1-Math.exp(-dt*(speed<6?14:physMix(11,1.4,physClamp((speed-24)/41,0,1)))));
 }
 c.yawRate=physClamp(c.yawRate,-4.1,4.1);
 c.a+=c.yawRate*dt;
 c.x+=c.vx*dt;c.y+=c.vy*dt;
 if(speed<1.2&&!gas&&!brake){c.vx*=.67;c.vy*=.67;}
 const compliance=physMix(1.53,.54,tune);suspensionStep(c,physClamp(ax/230,-1,1)*ch.height*compliance,physClamp(-ay/520,-1,1)*ch.height*compliance*Math.pow(s.mass,.18),ch,dt);
 const nfx=Math.cos(c.a),nfy=Math.sin(c.a),newU=c.vx*nfx+c.vy*nfy,newV=-c.vx*nfy+c.vy*nfx;
 c.slip=Math.atan2(newV,Math.max(18,Math.abs(newU)));
 return {speed:Math.hypot(c.vx,c.vy),forward:newU,side:newV,slip:c.slip,traction};
}
// Impact face is the panel at the point of contact, not a guess based on steering.
function impactFace(c,point){
 const L=c.spec.length*.5,B=c.spec.width*.5,fx=Math.cos(c.a),fy=Math.sin(c.a);
 let dx=(point?.x??c.x+fx*L)-c.x,dy=(point?.y??c.y+fy*L)-c.y;
 if(Math.hypot(dx,dy)<2&&point?.nx!==undefined){dx=point.nx*L;dy=point.ny*L;}
 const lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;
 return Math.abs(lx/L)>Math.abs(ly/B)?(lx>=0?'front':'rear'):(ly<0?'left':'right');
}
function impactZone(c,point){let face=impactFace(c,point);return face==='left'||face==='right'?'side':face;}
// Dissipated impact energy grows nonlinearly with closing velocity.
 function impactDamage(closingSpeed){return 5.6*Math.pow(Math.max(0,closingSpeed-24)/100,1.80);}
 const IMPACT_FACTORS={front:.72,rear:1,side:1.42};
function zoneDamageFactor(c,point){const zone=impactZone(c,point);return IMPACT_FACTORS[zone]*(zone==='rear'&&['coupe','sedan','hatch','budget'].includes(c.spec.bodyClass)&&!c.truck&&!c.truckTrailer? .65:1);}
function sameZoneSpeedFactors(a,b,point,speedA,speedB){
 const zoneA=impactZone(a,point),zoneB=impactZone(b,point?.nx===undefined?point:{...point,nx:-point.nx,ny:-point.ny});
 const same=zoneA===zoneB&&a.alive&&b.alive,delta=speedA-speedB;
 return {zoneA,zoneB,a:same&&delta>.01?.9:1,b:same&&delta<-.01?.9:1};
}
function impactYaw(c,ix,iy,impulseX,impulseY){
 if(!c.alive)return;chassisState(c);const inertia=(c.spec.length*c.spec.length+c.spec.width*c.spec.width)/12;
 // Linear impulse applied off-centre adds a yaw kick, proportional to lever arm.
 const angular=((ix-c.x)*impulseY-(iy-c.y)*impulseX)/Math.max(1,inertia);
 c.yawRate=physClamp(c.yawRate+angular*.50,-4.1,4.1);
}
