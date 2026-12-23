# bash tools/sheet.sh dir cols width  -> dir.jpg contact sheet
d=$1;c=${2:-2};w=${3:-1000};i=0;a=();f="";l="";for x in $d/*.jpg;do a+=(-i "$x");f+="[$i]scale=$w:-2[v$i];";i=$((i+1));done
n=$i;h=$((w*9/16/2*2));for((k=0;k<n;k++));do l+="$((k%c*w))_$((k/c*h))|";f+="";done;v="";for((k=0;k<n;k++));do v+="[v$k]";done
if [ $n = 1 ];then cp $d/*.jpg $d.jpg;else ffmpeg -v error -y "${a[@]}" -filter_complex "$f${v}xstack=inputs=$n:layout=${l%|}:fill=black" -frames:v 1 -q:v 2 $d.jpg;fi
