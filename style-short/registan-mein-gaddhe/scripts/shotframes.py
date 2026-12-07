import json,sys
W=json.load(open('src/films/desert/words.json'));C=[19,10,13,14,9,16,8,14,11,16,11,11,14,17,15,13]
LS=[sum(C[:i]) for i in range(16)]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=Lw
end=W[-1]['e']+0.45;LOOP=end-0.9
B=[0,Lw(0,5),Lw(0,12),L(1),L(2),Lw(2,7),L(3),Lw(3,5),L(4),L(5),Lw(5,6),Lw(5,12),L(6),Lw(6,5),L(7),Lw(7,8),L(8),Lw(8,3),L(9),Lw(9,8),L(10),Lw(10,6),L(11),L(12),Lw(12,9),L(13),Lw(13,5),Lw(13,11),L(14),Lw(14,9),L(15),Lw(15,6),LOOP,end]
fr=[]
for a,b in zip(B,B[1:]): fr.append(int((a+(b-a)*float(sys.argv[1] if len(sys.argv)>1 else .6))*30))
print(' '.join(map(str,fr)))
