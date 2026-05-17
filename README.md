# 2d_laplacian_smoothing

Simulating 2D Laplacian smoothing on polylines using Javascript.  
GUI has been formulated with HTML5 & CSS stylesheet.  

## How to use

- Clinking the left button of a PC mouse in the "INPUT" canvas draws a black dot.
- This black dot is a point of a polyline.
- Repeating the point creation operation creates a polyline.
- If you want to a closed plyline, please press "Close".
- Pressing the "APPLY" button starts Laplacian smoothing for a polyline.
- The "OUTPUT" canvas shows smoothing results in real time.

## GUI

|Panel|GUI|Name|Note|Available|
|-----|---|----|----|---------|
|METHOD|Radio button|Laplacian|Laplacian smoothing|yes|
||Radio button|Taubin|Taubin Lambda Mu Filter|no|
||Button|APPLY|Apply selected smoothign method|yes|
||Button|UNDO|Undo a polyline in the OUTPUT canvas|yes|
||BUtton|RESET|Clear polylines in both the INPUT and OUTPUT canvas|yes|
|PARAMETERS|Text field|ITERATION|The number of iterating the selected method|yes|
||Text field|STEP SIZE|The step size at a operation of the selected method|yes|
||Check box|Show update vectors|Show update vectors for the polyline in the OUTPUT canvas|yes|
|WEIGHT|Radio button|None|No weight for smoothing|yes|
||Radio button|Equal|Equal weight for smoothing|no|
||Radio button|Desbrun|Desbrun weight for smoothing|no|



