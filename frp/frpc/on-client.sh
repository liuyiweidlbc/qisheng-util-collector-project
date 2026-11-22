pids=$(ps -ef | grep '/frpc/frpc -c /frpc/frpc.toml' | grep -v grep | awk '{print $2}')

# 逐个kill进程
for pid in $pids; do
    kill -9 $pid
done
/frpc/frpc -c /frpc/frpc.toml >/frpc/client-acess.log 2>&1 &
