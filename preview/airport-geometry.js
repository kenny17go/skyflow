// SkyFlow V2.2 candidate geometry; normalized image coordinates, not operational airport charts.
window.SkyFlowGeometry = {
 TPE: {
 image:"assets/TPE.webp", status:"candidate",
 runways:[
 {id:"05L/23R",start:[.075,.352],end:[.907,.214],exit:[.875,.22],entry:[.075,.352]},
 {id:"05R/23L",start:[.075,.804],end:[.952,.603],exit:[.91,.613],entry:[.075,.804]}
 ],
 gates:[
 {id:"A1",point:[.285,.438],lane:0},{id:"A2",point:[.365,.432],lane:0},
 {id:"B1",point:[.313,.556],lane:1},{id:"B2",point:[.39,.536],lane:1}
 ],
 // Candidate centerlines for visual calibration, not yet connected to aircraft movement.
 taxiways:[
 [[.075,.352],[.18,.335],[.20,.38],[.29,.365],[.285,.438]],
 [[.907,.214],[.87,.265],[.71,.29],[.47,.34],[.365,.432]],
 [[.075,.804],[.18,.78],[.19,.71],[.30,.68],[.313,.556]],
 [[.952,.603],[.86,.63],[.72,.66],[.48,.71],[.39,.536]]
 ]
 }
};
